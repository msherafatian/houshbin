from fastapi import Depends
from api.routes.auth import require_admin, require_origin

import hashlib
import math

from functools import lru_cache
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
import sklearn

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from api.database import get_connection


router = APIRouter(
    prefix="/api/v1/predictions",
    tags=["Experimental Predictions"],
)

ROOT = Path(__file__).resolve().parents[2]

ARTIFACT_NAME = "smile_ridge_preoperative"
MODEL_VERSION = "1.0.0"

EXPECTED_PATH = (
    ROOT / "models" / "artifacts" /
    f"{ARTIFACT_NAME}_{MODEL_VERSION}.joblib"
)


class PredictionInput(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False,
    )

    synthetic_confirmed: Literal[True]

    age_years: int = Field(ge=23, le=40)

    sex: Literal["male", "female"]

    pre_sphere_d: float = Field(ge=-8, le=-1)

    pre_cylinder_d: float = Field(ge=-2.5, le=0)

    pre_axis_deg: float = Field(ge=0, le=180)

    pre_iop_mmhg: float = Field(ge=10, le=23)

    pre_cct_um: float = Field(ge=491, le=630)

    pre_acd_mm: float = Field(ge=2.61, le=3.86)


@lru_cache(maxsize=1)
def load_model():
    with get_connection() as conn:
        artifact = conn.execute(
            """
            SELECT
                storage_uri,
                file_checksum,
                artifact_id
            FROM ml.model_artifacts
            WHERE artifact_name = %s
              AND artifact_version = %s
              AND status = 'experimental'
            """,
            (ARTIFACT_NAME, MODEL_VERSION),
        ).fetchall()

    if len(artifact) != 1:
        raise RuntimeError(
            "Expected one registered model artifact."
        )

    record = artifact[0]

    path = (
        ROOT / record["storage_uri"]
    ).resolve()

    if path != EXPECTED_PATH.resolve():
        raise RuntimeError(
            "Unexpected model artifact path."
        )

    if not path.is_file():
        raise RuntimeError(
            "Registered model artifact is unavailable."
        )

    content = path.read_bytes()

    checksum = hashlib.sha256(content).hexdigest()

    if checksum != record["file_checksum"]:
        raise RuntimeError(
            "Model artifact checksum mismatch."
        )

    # Never load user-uploaded joblib or pickle files.
    import io

    bundle = joblib.load(io.BytesIO(content))

    metadata = bundle["metadata"]

    if metadata["sklearn_version"] != sklearn.__version__:
        raise RuntimeError(
            "Model software version mismatch."
        )

    if metadata["clinical_use"] is not False:
        raise RuntimeError(
            "Unexpected clinical-use configuration."
        )

    return bundle


@router.get("/model")
def model_information():
    try:
        bundle = load_model()
        return bundle["metadata"]
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Experimental model unavailable.",
        )


@router.post("/smile", dependencies=[Depends(require_admin), Depends(require_origin)])
def predict_smile(request: PredictionInput):
    try:
        bundle = load_model()
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Experimental model unavailable.",
        )

    metadata = bundle["metadata"]

    values = request.model_dump(
        exclude={"synthetic_confirmed"}
    )

    for field, limits in (
        metadata["training_ranges"].items()
    ):
        if not limits["min"] <= values[field] <= limits["max"]:
            raise HTTPException(
                status_code=422,
                detail=f"{field} is outside the training range.",
            )

    angle = math.radians(
        2 * values["pre_axis_deg"]
    )

    cylinder = values["pre_cylinder_d"]

    values["j0"] = (
        -cylinder / 2 * math.cos(angle)
    )

    values["j45"] = (
        -cylinder / 2 * math.sin(angle)
    )

    X = pd.DataFrame(
        [values],
        columns=metadata["features"],
    )

    prediction = float(
        bundle["pipeline"].predict(X)[0]
    )

    if not math.isfinite(prediction):
        raise HTTPException(
            status_code=500,
            detail="Invalid numerical model output.",
        )

    return {
        "predicted_se_d": round(prediction, 4),
        "procedure": "SMILE",
        "followup_label": "4 years",
        "model_version": metadata["model_version"],
        "algorithm": metadata["algorithm"],
        "training_observations":
            metadata["training_observations"],
        "reference_cv_mae":
            metadata["reference_cv_mae"],
        "reference_cv_r2":
            metadata["reference_cv_r2"],
        "prediction_interval": None,
        "clinical_use": False,
        "research_only": True,
        "warnings": [
            "Synthetic demonstration only.",
            "Patient independence has not been verified.",
            "Clinical predictive validity is not established.",
            "No calibrated prediction interval is available.",
            "Inputs within marginal training ranges may still be out of distribution.",
        ],
    }
