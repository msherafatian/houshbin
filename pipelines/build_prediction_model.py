import hashlib
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import psycopg
import sklearn

from sqlalchemy import create_engine
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import (
    StandardScaler,
    OneHotEncoder,
)
from sklearn.pipeline import Pipeline
from sklearn.linear_model import Ridge


ROOT = Path(__file__).resolve().parents[1]

ARTIFACT_DIR = ROOT / "models" / "artifacts"
ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)

MODEL_VERSION = "1.0.0"
ARTIFACT_NAME = "smile_ridge_preoperative"

NUMERIC_FEATURES = [
    "age_years",
    "pre_sphere_d",
    "j0",
    "j45",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm",
]

CATEGORICAL_FEATURES = ["sex"]

FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES

TARGET = "target_se_d"

engine = create_engine(
    "postgresql+psycopg:///houshbin"
)

df = pd.read_sql(
    """
    SELECT *
    FROM ml.smile_preoperative_v1
    ORDER BY raw_record_id
    """,
    engine,
)

if len(df) != 55:
    raise RuntimeError(
        "Unexpected dataset size. Review the dataset "
        "before releasing this model version."
    )

angle = np.deg2rad(
    2 * df["pre_axis_deg"].astype(float)
)

cylinder = df["pre_cylinder_d"].astype(float)

df["j0"] = -cylinder / 2 * np.cos(angle)
df["j45"] = -cylinder / 2 * np.sin(angle)

X = df[FEATURES].copy()
y = df[TARGET].astype(float)

if X.isna().any().any() or y.isna().any():
    raise RuntimeError("Missing training values.")

if not np.isfinite(
    X[NUMERIC_FEATURES].astype(float)
).all().all():
    raise RuntimeError("Non-finite training features.")

if not np.isfinite(y).all():
    raise RuntimeError("Non-finite training targets.")

preprocessor = ColumnTransformer(
    transformers=[
        (
            "numeric",
            StandardScaler(),
            NUMERIC_FEATURES,
        ),
        (
            "categorical",
            OneHotEncoder(
                handle_unknown="ignore",
                sparse_output=False,
            ),
            CATEGORICAL_FEATURES,
        ),
    ]
)

pipeline = Pipeline([
    ("preprocessing", preprocessor),
    ("regressor", Ridge(alpha=10)),
])

pipeline.fit(X, y)

input_fields = [
    "age_years",
    "pre_sphere_d",
    "pre_cylinder_d",
    "pre_axis_deg",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm",
]

training_ranges = {
    field: {
        "min": float(df[field].min()),
        "max": float(df[field].max()),
    }
    for field in input_fields
}

snapshot = df[
    ["raw_record_id"] + FEATURES + [TARGET]
].copy()

snapshot["raw_record_id"] = (
    snapshot["raw_record_id"].astype(str)
)

dataset_checksum = hashlib.sha256(
    snapshot.to_csv(index=False).encode("utf-8")
).hexdigest()

with psycopg.connect("dbname=houshbin") as conn:
    reference = conn.execute(
        """
        SELECT
            r.model_run_id,
            e.experiment_code,
            e.validation_run_id,
            e.mapping_version,
            MAX(m.metric_value) FILTER (
                WHERE m.metric_name = 'mae'
                AND m.aggregation = 'mean'
            ) AS cv_mae,
            MAX(m.metric_value) FILTER (
                WHERE m.metric_name = 'r2'
                AND m.aggregation = 'mean'
            ) AS cv_r2
        FROM ml.model_runs r
        JOIN ml.experiments e
            ON e.experiment_id = r.experiment_id
        LEFT JOIN ml.metrics m
            ON m.model_run_id = r.model_run_id
        WHERE e.experiment_code = 'smile-baseline-v1'
          AND r.algorithm = 'Ridge'
          AND r.feature_set = 'default'
        GROUP BY r.model_run_id, e.experiment_id
        """
    ).fetchall()

    if len(reference) != 1:
        raise RuntimeError(
            "Expected one registered baseline Ridge run."
        )

    (
        model_run_id,
        experiment_code,
        validation_run_id,
        mapping_version,
        cv_mae,
        cv_r2,
    ) = reference[0]

    if cv_mae is None or cv_r2 is None:
        raise RuntimeError(
            "Reference evaluation metrics are missing."
        )

    existing = conn.execute(
        """
        SELECT artifact_id
        FROM ml.model_artifacts
        WHERE model_run_id = %s
          AND artifact_name = %s
          AND artifact_version = %s
        """,
        (
            model_run_id,
            ARTIFACT_NAME,
            MODEL_VERSION,
        ),
    ).fetchone()

    if existing:
        raise RuntimeError(
            "This artifact version is already registered. "
            "Do not overwrite a registered model release."
        )

    metadata = {
        "artifact_name": ARTIFACT_NAME,
        "model_version": MODEL_VERSION,
        "algorithm": "Ridge regression",
        "procedure": "SMILE",
        "target": "Four-year spherical equivalent",
        "unit": "diopters",
        "training_observations": len(df),
        "dataset_checksum": dataset_checksum,
        "reference_experiment": experiment_code,
        "reference_cv_mae": float(cv_mae),
        "reference_cv_r2": float(cv_r2),
        "validation_run_id": str(validation_run_id),
        "mapping_version": mapping_version,
        "features": FEATURES,
        "training_ranges": training_ranges,
        "supported_sex": sorted(
            df["sex"].unique().tolist()
        ),
        "sklearn_version": sklearn.__version__,
        "patient_independence_verified": False,
        "clinical_use": False,
        "status": "experimental",
    }

    artifact_path = (
        ARTIFACT_DIR /
        f"{ARTIFACT_NAME}_{MODEL_VERSION}.joblib"
    )

    if artifact_path.exists():
        raise RuntimeError(
            "Artifact file already exists. "
            "Review it before continuing."
        )

    joblib.dump(
        {
            "pipeline": pipeline,
            "metadata": metadata,
        },
        artifact_path,
        compress=3,
    )

    checksum = hashlib.sha256(
        artifact_path.read_bytes()
    ).hexdigest()

    storage_uri = str(
        artifact_path.relative_to(ROOT)
    )

    artifact_id = conn.execute(
        """
        INSERT INTO ml.model_artifacts (
            model_run_id,
            artifact_name,
            artifact_version,
            artifact_format,
            storage_uri,
            file_checksum,
            file_size_bytes,
            status
        )
        VALUES (
            %s, %s, %s, %s, %s, %s, %s,
            'experimental'
        )
        RETURNING artifact_id
        """,
        (
            model_run_id,
            ARTIFACT_NAME,
            MODEL_VERSION,
            "joblib",
            storage_uri,
            checksum,
            artifact_path.stat().st_size,
        ),
    ).fetchone()[0]

    conn.commit()

print("\nMODEL ARTIFACT REGISTERED")
print("Artifact ID:", artifact_id)
print("Artifact:", artifact_path)
print("SHA-256:", checksum)

print(
    json.dumps(metadata, indent=2)
)
