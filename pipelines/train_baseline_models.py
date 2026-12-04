import json
from pathlib import Path

import numpy as np
import pandas as pd
import sklearn

from sqlalchemy import create_engine

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import (
    StandardScaler,
    OneHotEncoder
)
from sklearn.pipeline import Pipeline
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import Ridge
from sklearn.ensemble import (
    RandomForestRegressor,
    GradientBoostingRegressor
)
from sklearn.model_selection import (
    RepeatedKFold,
    cross_validate
)

PROJECT_ROOT = Path(__file__).resolve().parents[1]

RANDOM_STATE = 42

engine = create_engine(
    "postgresql+psycopg:///houshbin"
)

df = pd.read_sql(
    """
    SELECT *
    FROM ml.smile_preoperative_v1
    ORDER BY observation_id
    """,
    engine
)

# Represent astigmatism using power vectors.
# This respects the circular nature of axis.

axis_rad = np.deg2rad(
    2 * df["pre_axis_deg"]
)

df["j0"] = (
    -df["pre_cylinder_d"] / 2
    * np.cos(axis_rad)
)

df["j45"] = (
    -df["pre_cylinder_d"] / 2
    * np.sin(axis_rad)
)

numeric_features = [
    "age_years",
    "pre_sphere_d",
    "j0",
    "j45",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm"
]

categorical_features = ["sex"]

features = (
    numeric_features
    + categorical_features
)

X = df[features].copy()
y = df["target_se_d"].copy()

if X.isna().any().any() or y.isna().any():
    raise ValueError("Missing model inputs or targets")

if not np.isfinite(
    X[numeric_features].to_numpy(dtype=float)
).all():
    raise ValueError("Non-finite model inputs")

if not np.isfinite(y.to_numpy(dtype=float)).all():
    raise ValueError("Non-finite targets")

models = {
    "Dummy": DummyRegressor(
        strategy="mean"
    ),

    "Ridge": Ridge(
        alpha=10.0
    ),

    "Random Forest": RandomForestRegressor(
        n_estimators=300,
        max_depth=4,
        min_samples_leaf=3,
        random_state=RANDOM_STATE,
        n_jobs=1
    ),

    "Gradient Boosting": GradientBoostingRegressor(
        n_estimators=100,
        learning_rate=0.03,
        max_depth=2,
        min_samples_leaf=3,
        random_state=RANDOM_STATE
    )
}

cv = RepeatedKFold(
    n_splits=5,
    n_repeats=10,
    random_state=RANDOM_STATE
)

scoring = {
    "mae": "neg_mean_absolute_error",
    "rmse": "neg_root_mean_squared_error",
    "r2": "r2"
}

results = []

print("HOUSHBIN Baseline Model Experiment")
print(f"Observations: {len(X)}")
print(f"Features: {len(features)}")
print("Cross-validation: 5 folds x 10 repeats")
print("Patient-level independence: unverified")

for name, model in models.items():

    preprocessing = ColumnTransformer([
        (
            "numeric",
            StandardScaler(),
            numeric_features
        ),
        (
            "categorical",
            OneHotEncoder(
                handle_unknown="ignore",
                sparse_output=False
            ),
            categorical_features
        )
    ])

    pipeline = Pipeline([
        ("preprocessing", preprocessing),
        ("model", model)
    ])

    scores = cross_validate(
        pipeline,
        X,
        y,
        cv=cv,
        scoring=scoring,
        n_jobs=1,
        error_score="raise"
    )

    result = {
        "model": name,
        "mae": float(
            -scores["test_mae"].mean()
        ),
        "mae_sd": float(
            scores["test_mae"].std()
        ),
        "rmse": float(
            -scores["test_rmse"].mean()
        ),
        "r2": float(
            scores["test_r2"].mean()
        )
    }

    results.append(result)

    print(f"\n{name}")
    print(f"  MAE:  {result['mae']:.4f} D")
    print(f"  RMSE: {result['rmse']:.4f} D")
    print(f"  R2:   {result['r2']:.4f}")

results_df = pd.DataFrame(results)

results_df = results_df.sort_values("mae")

print("\nModel comparison:")
print(
    results_df.round(4).to_string(index=False)
)

output_dir = (
    PROJECT_ROOT
    / "models"
    / "experiments"
)

output_dir.mkdir(
    parents=True,
    exist_ok=True
)

report = {
    "experiment": "smile-baseline-v1",
    "dataset": "ml.smile_preoperative_v1",
    "validation_run_id": str(
        df["validation_run_id"].iloc[0]
    ),
    "mapping_version": str(
        df["mapping_version"].iloc[0]
    ),
    "observations": len(X),
    "features": features,
    "target": "4-year spherical equivalent",
    "sklearn_version": sklearn.__version__,
    "random_state": RANDOM_STATE,
    "cv_folds": 5,
    "cv_repeats": 10,
    "patient_independence_verified": False,
    "clinical_use": False,
    "results": results_df.to_dict(
        orient="records"
    )
}

output_file = (
    output_dir
    / "smile_baseline_v1.json"
)

output_file.write_text(
    json.dumps(report, indent=2)
)

print(f"\nReport saved: {output_file}")
print("Experiment completed successfully.")
