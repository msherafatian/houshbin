import hashlib
import json
import math
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb


REPORT_DIR = Path("models/experiments")
DATABASE_URL = "dbname=houshbin"


def normalize_results(report):
    if report["experiment"] == "smile-tabpfn-v1":
        if report.get("status") != "completed":
            raise ValueError("TabPFN experiment is incomplete")

        return [{
            "algorithm": "TabPFN",
            "feature_set": "default",
            "features": report["features"],
            "mae": report["mean_mae"],
            "mae_sd": report["mae_sd"],
            "rmse": report["mean_rmse"],
            "r2": report["mean_r2"],
            "fold_results": report["fold_results"],
            "device": report.get("device"),
        }]

    results = []

    for item in report["results"]:
        result = dict(item)

        result["algorithm"] = item.get(
            "algorithm", item.get("model")
        )

        result["feature_set"] = item.get(
            "feature_set", "default"
        )

        result["features"] = item.get(
            "features", report.get("features", [])
        )

        results.append(result)

    return results


def register_report(cur, path):
    content = path.read_bytes()
    checksum = hashlib.sha256(content).hexdigest()
    report = json.loads(content)

    if report["clinical_use"] is not False:
        raise ValueError("Clinical-use reports are not supported")

    if report.get("status", "completed") != "completed":
        raise ValueError("Experiment is not completed")

    results = normalize_results(report)

    versions = {
        key: value
        for key, value in report.items()
        if key.endswith("_version")
        and key != "mapping_version"
    }

    cur.execute(
        """
        INSERT INTO ml.experiments (
            experiment_code,
            dataset_name,
            validation_run_id,
            mapping_version,
            observation_count,
            target_description,
            random_state,
            cv_folds,
            cv_repeats,
            patient_independence_verified,
            clinical_use,
            software_versions,
            report_filename,
            report_checksum,
            original_report
        )
        VALUES (
            %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s
        )
        ON CONFLICT (report_checksum)
        DO NOTHING
        RETURNING experiment_id
        """,
        (
            report["experiment"],
            report["dataset"],
            report["validation_run_id"],
            report["mapping_version"],
            report["observations"],
            report.get("target"),
            report["random_state"],
            report["cv_folds"],
            report["cv_repeats"],
            report["patient_independence_verified"],
            report["clinical_use"],
            Jsonb(versions),
            path.name,
            checksum,
            Jsonb(report),
        ),
    )

    row = cur.fetchone()

    if row is None:
        print(f"Already registered: {path.name}")
        return

    experiment_id = row[0]
    metric_count = 0
    fold_count = 0

    expected_folds = (
        report["cv_folds"] * report["cv_repeats"]
    )

    for result in results:
        cur.execute(
            """
            INSERT INTO ml.model_runs (
                experiment_id,
                algorithm,
                feature_set,
                features,
                device,
                status
            )
            VALUES (%s, %s, %s, %s, %s, 'completed')
            RETURNING model_run_id
            """,
            (
                experiment_id,
                result["algorithm"],
                result["feature_set"],
                Jsonb(result["features"]),
                result.get("device"),
            ),
        )

        model_run_id = cur.fetchone()[0]

        metric_specs = [
            ("mae", "mae", "D", "mean"),
            ("mae_sd", "mae", "D", "std"),
            ("rmse", "rmse", "D", "mean"),
            ("r2", "r2", None, "mean"),
        ]

        for key, name, unit, aggregation in metric_specs:
            if key not in result:
                continue

            value = float(result[key])

            if not math.isfinite(value):
                raise ValueError(f"Invalid metric: {key}")

            if name in ("mae", "rmse") and value < 0:
                raise ValueError(f"Negative error metric: {key}")

            cur.execute(
                """
                INSERT INTO ml.metrics (
                    model_run_id,
                    metric_name,
                    metric_value,
                    unit,
                    aggregation
                )
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    model_run_id,
                    name,
                    value,
                    unit,
                    aggregation,
                ),
            )

            metric_count += 1

        folds = result.get("fold_results", [])

        if folds and len(folds) != expected_folds:
            raise ValueError("Unexpected fold count")

        for index, fold in enumerate(folds, start=1):
            cur.execute(
                """
                INSERT INTO ml.fold_results (
                    model_run_id,
                    fold_number,
                    mae,
                    rmse,
                    r2,
                    elapsed_seconds,
                    original_result
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    model_run_id,
                    fold.get("fold", index),
                    fold["mae"],
                    fold["rmse"],
                    fold["r2"],
                    fold.get("seconds"),
                    Jsonb(fold),
                ),
            )

            fold_count += 1

    print(f"Registered: {path.name}")
    print(f"  Experiment ID: {experiment_id}")
    print(f"  Model configurations: {len(results)}")
    print(f"  Metrics: {metric_count}")
    print(f"  Fold results: {fold_count}")


def main():
    paths = sorted(REPORT_DIR.glob("*.json"))

    if not paths:
        raise FileNotFoundError("No experiment reports found")

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            for path in paths:
                register_report(cur, path)

    print("\nExperiment registration completed successfully.")


if __name__ == "__main__":
    main()
