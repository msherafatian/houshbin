import json
import time
from pathlib import Path
from importlib.metadata import version

import numpy as np
import pandas as pd
import torch

from sqlalchemy import create_engine
from tabpfn import TabPFNRegressor

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import Ridge
from sklearn.dummy import DummyRegressor

from sklearn.model_selection import RepeatedKFold
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

ROOT = Path(__file__).resolve().parents[1]
SEED = 42

device = (
    "mps"
    if torch.backends.mps.is_available()
    else "cpu"
)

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

axis = np.deg2rad(
    2 * df["pre_axis_deg"]
)

df["j0"] = (
    -df["pre_cylinder_d"] / 2
    * np.cos(axis)
)

df["j45"] = (
    -df["pre_cylinder_d"] / 2
    * np.sin(axis)
)

df["sex"] = df["sex"].map({
    "male": 0,
    "female": 1
})

core = [
    "age_years",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm"
]

feature_sets = {
    "full": core + [
        "pre_sphere_d",
        "j0",
        "j45",
        "sex"
    ],
    "reduced": core + ["sex"],
    "reported_se": core + [
        "pre_reported_se_d",
        "sex"
    ],
    "calculated_se": core + [
        "pre_calculated_se_d",
        "sex"
    ]
}

y = df["target_se_d"].to_numpy(
    dtype=float
)

cv = RepeatedKFold(
    n_splits=5,
    n_repeats=10,
    random_state=SEED
)

splits = list(cv.split(df))
results = []

start = time.perf_counter()

print("HOUSHBIN Feature Sensitivity Analysis")
print("Observations:", len(df))
print("Device:", device)

for name, features in feature_sets.items():

    X = df[features].to_numpy(dtype=float)

    if not np.isfinite(X).all():
        raise ValueError(
            f"Invalid features: {name}"
        )

    print(f"\nFeature set: {name}")
    print("Features:", features)

    for algorithm in ["Ridge", "TabPFN"]:

        fold_results = []

        for train, test in splits:

            if algorithm == "Ridge":

                preprocessing = ColumnTransformer([
                    (
                        "numeric",
                        StandardScaler(),
                        list(range(X.shape[1] - 1))
                    ),
                    (
                        "sex",
                        "passthrough",
                        [X.shape[1] - 1]
                    )
                ])

                model = Pipeline([
                    ("preprocessing", preprocessing),
                    ("model", Ridge(alpha=10.0))
                ])

            else:

                model = TabPFNRegressor(
                    device=device,
                    random_state=SEED,
                    categorical_features_indices=[
                        X.shape[1] - 1
                    ]
                )

            model.fit(X[train], y[train])

            pred = model.predict(X[test])

            fold_results.append({
                "mae": float(
                    mean_absolute_error(y[test], pred)
                ),
                "rmse": float(
                    np.sqrt(
                        mean_squared_error(y[test], pred)
                    )
                ),
                "r2": float(
                    r2_score(y[test], pred)
                )
            })

            del model

            if algorithm == "TabPFN" and device == "mps":
                torch.mps.empty_cache()

        result = {
            "feature_set": name,
            "algorithm": algorithm,
            "features": features,
            "mae": float(np.mean([
                r["mae"] for r in fold_results
            ])),
            "rmse": float(np.mean([
                r["rmse"] for r in fold_results
            ])),
            "r2": float(np.mean([
                r["r2"] for r in fold_results
            ])),
            "fold_results": fold_results
        }

        results.append(result)

        print(
            f"{algorithm}: "
            f"MAE={result['mae']:.4f}, "
            f"RMSE={result['rmse']:.4f}, "
            f"R2={result['r2']:.4f}",
            flush=True
        )

summary = pd.DataFrame(results)[[
    "feature_set",
    "algorithm",
    "mae",
    "rmse",
    "r2"
]].sort_values("mae")

print("\nFinal sensitivity analysis:")
print(summary.round(4).to_string(index=False))

report = {
    "experiment": "smile-feature-sensitivity-v1",
    "dataset": "ml.smile_preoperative_v1",
    "observations": len(df),
    "validation_run_id": str(
        df["validation_run_id"].iloc[0]
    ),
    "mapping_version": str(
        df["mapping_version"].iloc[0]
    ),
    "random_state": SEED,
    "cv_folds": 5,
    "cv_repeats": 10,
    "tabpfn_version": version("tabpfn"),
    "sklearn_version": version("scikit-learn"),
    "patient_independence_verified": False,
    "clinical_use": False,
    "results": results
}

output = (
    ROOT / "models" / "experiments"
    / "smile_feature_sensitivity_v1.json"
)

output.write_text(
    json.dumps(report, indent=2)
)

print("\nReport saved:", output)
print("Elapsed seconds:", round(
    time.perf_counter() - start, 2
))
print("Sensitivity analysis completed.")
