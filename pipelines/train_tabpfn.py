import json
import time
from pathlib import Path
from importlib.metadata import version

import numpy as np
import pandas as pd
import torch

from sqlalchemy import create_engine
from tabpfn import TabPFNRegressor

from sklearn.model_selection import RepeatedKFold
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

ROOT = Path(__file__).resolve().parents[1]
RANDOM_STATE = 42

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

features = [
    "age_years",
    "pre_sphere_d",
    "j0",
    "j45",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm",
    "sex"
]

X = df[features].copy()

X["sex"] = X["sex"].map({
    "male": 0,
    "female": 1
})

X = X.to_numpy(dtype=float)

y = df["target_se_d"].to_numpy(
    dtype=float
)

if not np.isfinite(X).all():
    raise ValueError("Invalid input features")

if not np.isfinite(y).all():
    raise ValueError("Invalid prediction targets")

cv = RepeatedKFold(
    n_splits=5,
    n_repeats=10,
    random_state=RANDOM_STATE
)

output_dir = ROOT / "models" / "experiments"
output_dir.mkdir(parents=True, exist_ok=True)

output_file = (
    output_dir / "smile_tabpfn_v1.json"
)

results = []
start = time.perf_counter()

print("HOUSHBIN Foundation Model Experiment")
print("TabPFN:", version("tabpfn"))
print("Device:", device)
print("Observations:", len(X))
print("Features:", len(features))
print("Validation: 5 folds x 10 repeats")

def save_report(status):
    report = {
        "experiment": "smile-tabpfn-v1",
        "dataset": "ml.smile_preoperative_v1",
        "validation_run_id": str(
            df["validation_run_id"].iloc[0]
        ),
        "mapping_version": str(
            df["mapping_version"].iloc[0]
        ),
        "tabpfn_version": version("tabpfn"),
        "torch_version": torch.__version__,
        "device": device,
        "observations": len(X),
        "features": features,
        "random_state": RANDOM_STATE,
        "cv_folds": 5,
        "cv_repeats": 10,
        "completed_folds": len(results),
        "patient_independence_verified": False,
        "clinical_use": False,
        "status": status,
        "fold_results": results,
        "mean_mae": float(np.mean([
            r["mae"] for r in results
        ])),
        "mae_sd": float(np.std([
            r["mae"] for r in results
        ])),
        "mean_rmse": float(np.mean([
            r["rmse"] for r in results
        ])),
        "mean_r2": float(np.mean([
            r["r2"] for r in results
        ]))
    }

    output_file.write_text(
        json.dumps(report, indent=2)
    )

for fold, (train, test) in enumerate(
    cv.split(X), start=1
):
    fold_start = time.perf_counter()

    model = TabPFNRegressor(
        device=device,
        random_state=RANDOM_STATE,
        categorical_features_indices=[7]
    )

    model.fit(X[train], y[train])

    predictions = model.predict(X[test])

    result = {
        "fold": fold,
        "mae": float(
            mean_absolute_error(
                y[test], predictions
            )
        ),
        "rmse": float(
            np.sqrt(mean_squared_error(
                y[test], predictions
            ))
        ),
        "r2": float(
            r2_score(y[test], predictions)
        ),
        "seconds": round(
            time.perf_counter() - fold_start, 2
        )
    }

    results.append(result)

    print(
        f"Fold {fold:02d}/50 | "
        f"MAE: {result['mae']:.4f} | "
        f"RMSE: {result['rmse']:.4f} | "
        f"R2: {result['r2']:.4f} | "
        f"{result['seconds']:.1f}s",
        flush=True
    )

    save_report("running")

    del model

    if device == "mps":
        torch.mps.empty_cache()

    if fold == 5:
        print("\nInitial five folds completed.")
        print("Continuing full evaluation...\n")

save_report("completed")

print("\nFinal TabPFN results")

print("MAE:", np.mean([
    r["mae"] for r in results
]))

print("RMSE:", np.mean([
    r["rmse"] for r in results
]))

print("R2:", np.mean([
    r["r2"] for r in results
]))

print("Total seconds:", round(
    time.perf_counter() - start, 2
))

print("Report saved:", output_file)
print("Experiment completed successfully.")
