from fastapi import APIRouter

from api.database import get_connection


router = APIRouter(
    prefix="/api/v1",
    tags=["Artificial Intelligence"]
)


@router.get("/models")
def models():
    with get_connection() as conn:
        rows = conn.execute("""
            SELECT
                r.model_run_id,
                e.experiment_code,
                r.algorithm,
                r.feature_set,
                r.features,
                e.observation_count,
                e.cv_folds,
                e.cv_repeats,
                e.patient_independence_verified,
                e.clinical_use,
                MAX(m.metric_value) FILTER (
                    WHERE m.metric_name = 'mae'
                    AND m.aggregation = 'mean'
                ) AS mae,
                MAX(m.metric_value) FILTER (
                    WHERE m.metric_name = 'rmse'
                    AND m.aggregation = 'mean'
                ) AS rmse,
                MAX(m.metric_value) FILTER (
                    WHERE m.metric_name = 'r2'
                    AND m.aggregation = 'mean'
                ) AS r2,
                MAX(m.metric_value) FILTER (
                    WHERE m.metric_name = 'mae'
                    AND m.aggregation = 'std'
                ) AS mae_sd
            FROM ml.model_runs r
            JOIN ml.experiments e
                ON r.experiment_id = e.experiment_id
            LEFT JOIN ml.metrics m
                ON r.model_run_id = m.model_run_id
            GROUP BY
                r.model_run_id,
                e.experiment_id
            ORDER BY mae ASC NULLS LAST
        """).fetchall()

    return {
        "models": rows,
        "clinical_use": False,
        "mae_unit": "diopters",
    }


@router.get("/experiments")
def experiments():
    with get_connection() as conn:
        rows = conn.execute("""
            SELECT
                e.experiment_id,
                e.experiment_code,
                e.dataset_name,
                e.mapping_version,
                e.observation_count,
                e.target_description,
                e.cv_folds,
                e.cv_repeats,
                e.software_versions,
                e.patient_independence_verified,
                e.clinical_use,
                COUNT(r.model_run_id)
                    AS model_configurations
            FROM ml.experiments e
            LEFT JOIN ml.model_runs r
                ON e.experiment_id = r.experiment_id
            GROUP BY e.experiment_id
            ORDER BY e.experiment_code
        """).fetchall()

    return {"experiments": rows}
