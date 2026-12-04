from collections import Counter
from decimal import Decimal, InvalidOperation
import argparse

import psycopg
from psycopg.types.json import Jsonb

ENGINE_VERSION = "0.1.0"
SE_TOLERANCE = Decimal("0.01")

RULES = [
    (
        "DQ001", "Exact duplicate",
        "Repeated original record checksum",
        "uniqueness", "error"
    ),
    (
        "DQ002", "Missing patient identifier",
        "Patient-level linkage cannot be established",
        "identity", "warning"
    ),
    (
        "DQ003", "Preoperative SE inconsistency",
        "Reported SE differs from calculated SE",
        "consistency", "warning"
    ),
    (
        "DQ004", "Invalid postoperative axis",
        "Axis is outside the range 0 to 180 degrees",
        "range", "error"
    ),
    (
        "DQ005", "Postoperative SE inconsistency",
        "Reported postoperative SE differs from calculated SE",
        "consistency", "error"
    ),
    (
        "DQ006", "Suspected column misalignment",
        "LASEK records require source mapping verification",
        "structure", "critical"
    ),
]


def number(value):
    try:
        result = Decimal(str(value))
        return result if result.is_finite() else None
    except (InvalidOperation, TypeError, ValueError):
        return None


def main():

    parser = argparse.ArgumentParser()
    parser.add_argument("--batch-id", required=True)
    args = parser.parse_args()

    batch_id = args.batch_id
    counts = Counter()
    issue_counts = Counter()
    seen_checksums = set()

    with psycopg.connect("dbname=houshbin") as conn:
        with conn.cursor() as cur:

            rule_ids = {}
            severities = {}

            for code, name, description, category, severity in RULES:

                cur.execute(
                    """
                    INSERT INTO quality.validation_rules
                    (
                        rule_code, rule_name, description,
                        category, severity, rule_version
                    )
                    VALUES (%s, %s, %s, %s, %s, 1)
                    ON CONFLICT (rule_code, rule_version)
                    DO NOTHING
                    """,
                    (code, name, description, category, severity)
                )

                cur.execute(
                    """
                    SELECT rule_id
                    FROM quality.validation_rules
                    WHERE rule_code = %s
                      AND rule_version = 1
                    """,
                    (code,)
                )

                rule_ids[code] = cur.fetchone()[0]
                severities[code] = severity

            cur.execute(
                """
                SELECT record_id, row_number,
                       original_data, record_checksum
                FROM raw.records
                WHERE batch_id = %s
                ORDER BY row_number
                """,
                (batch_id,)
            )

            records = cur.fetchall()

            if not records:
                raise ValueError("No records found for batch")

            cur.execute(
                """
                INSERT INTO quality.validation_runs
                (batch_id, engine_version)
                VALUES (%s, %s)
                RETURNING run_id
                """,
                (batch_id, ENGINE_VERSION)
            )

            run_id = cur.fetchone()[0]

            for record_id, row_number, data, checksum in records:

                problems = []

                def add_issue(code, field, observed, expected, message):

                    problems.append(code)
                    issue_counts[code] += 1

                    cur.execute(
                        """
                        INSERT INTO quality.issues
                        (
                            run_id, batch_id, record_id,
                            rule_id, field_name,
                            observed_value, expected_value,
                            message
                        )
                        VALUES (%s, %s, %s, %s,
                                %s, %s, %s, %s)
                        """,
                        (
                            run_id, batch_id, record_id,
                            rule_ids[code], field,
                            Jsonb(observed), Jsonb(expected),
                            message
                        )
                    )

                # DQ001: exact duplicates

                if checksum in seen_checksums:
                    add_issue(
                        "DQ001", "record_checksum",
                        checksum, None,
                        "Duplicate of an earlier source row"
                    )

                seen_checksums.add(checksum)

                # DQ002: unavailable patient linkage

                add_issue(
                    "DQ002", "patient_id",
                    None, "Reliable patient identifier",
                    "Patient-level linkage is unavailable"
                )

                # DQ003: preoperative spherical equivalent

                def check_se(code, sph_key, cyl_key, se_key):

                    sph = number(data.get(sph_key))
                    cyl = number(data.get(cyl_key))
                    reported = number(data.get(se_key))

                    if None in (sph, cyl, reported):
                        return

                    calculated = sph + cyl / Decimal("2")

                    if abs(reported - calculated) > SE_TOLERANCE:
                        add_issue(
                            code, se_key,
                            str(reported), str(calculated),
                            "Spherical equivalent mismatch"
                        )

                check_se(
                    "DQ003",
                    "pre_Sph",
                    "pre_cyl",
                    "Pre_SpE"
                )

                # DQ006: suspected LASEK mapping problem

                if number(data.get("LASEK")) == 1:

                    add_issue(
                        "DQ006", "postoperative_columns",
                        "LASEK", "Verified source mapping",
                        "Suspected column misalignment"
                    )

                else:

                    # DQ004: postoperative axis validation

                    for field in (
                        "1wk_fu_axis",
                        "4yr_fu_asix"
                    ):

                        axis = number(data.get(field))

                        if axis is not None and not 0 <= axis <= 180:
                            add_issue(
                                "DQ004", field,
                                str(axis), "0-180",
                                "Axis outside expected range"
                            )

                    # DQ005: postoperative SE validation

                    check_se(
                        "DQ005",
                        "1wk_fu_sph",
                        "1wk_fu_cyl",
                        "1wk_SE_post"
                    )

                    check_se(
                        "DQ005",
                        "4yr_fu_sph",
                        "4yr_fu_cyl",
                        "4yr_fu_SE_FU"
                    )

                # Determine record assessment

                levels = {
                    severities[code] for code in problems
                }

                if levels.intersection({"error", "critical"}):
                    status = "quarantined"
                elif "warning" in levels:
                    status = "flagged"
                else:
                    status = "accepted"

                counts[status] += 1

                cur.execute(
                    """
                    INSERT INTO quality.record_assessments
                    (
                        run_id, batch_id, record_id,
                        status, rationale
                    )
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (
                        run_id, batch_id, record_id,
                        status,
                        ", ".join(problems) or "No issues"
                    )
                )

            summary = {
                "total_records": len(records),
                "assessments": dict(counts),
                "issues_by_rule": dict(issue_counts)
            }

            cur.execute(
                """
                UPDATE quality.validation_runs
                SET status = 'completed',
                    completed_at = NOW(),
                    summary = %s
                WHERE run_id = %s
                """,
                (Jsonb(summary), run_id)
            )

    print("HOUSHBIN Data Integrity Engine")
    print(f"Engine version: {ENGINE_VERSION}")
    print(f"Validation run: {run_id}")
    print(f"Records examined: {len(records)}")

    print("\nRecord assessments:")

    for status in ("accepted", "flagged", "quarantined"):
        print(f"  {status}: {counts[status]}")

    print("\nIssues by rule:")

    for code, name, *_ in RULES:
        print(f"  {code} - {name}: {issue_counts[code]}")

    print("\nValidation completed successfully.")


if __name__ == "__main__":
    main()
