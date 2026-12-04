from fastapi import FastAPI, HTTPException

from api.database import get_connection


app = FastAPI(
    title="HOUSHBIN API",
    description=(
        "Ophthalmic data integration, predictive "
        "intelligence and collaborative research."
    ),
    version="0.1.0",
)


@app.get("/")
def root():
    return {
        "platform": "HOUSHBIN",
        "tagline": "Where vision meets intelligence",
        "version": "0.1.0",
        "status": "operational",
        "clinical_use": False,
    }


@app.get("/api/v1/health")
def health():
    try:
        with get_connection() as conn:
            result = conn.execute(
                "SELECT current_database() AS database"
            ).fetchone()

        return {
            "status": "healthy",
            "database": result["database"],
            "database_connected": True,
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Database connection unavailable",
        )


@app.get("/api/v1/overview")
def overview():
    with get_connection() as conn:
        result = conn.execute("""
            SELECT
                (SELECT COUNT(*) FROM raw.records)
                    AS raw_records,
                (SELECT COUNT(*) FROM research.observations)
                    AS research_observations,
                (SELECT COUNT(*) FROM research.measurements)
                    AS measurements,
                (SELECT COUNT(*) FROM quality.issues)
                    AS quality_issues,
                (SELECT COUNT(*) FROM ml.experiments)
                    AS experiments,
                (SELECT COUNT(*) FROM ml.model_runs)
                    AS model_configurations,
                (SELECT COUNT(*) FROM ml.metrics)
                    AS evaluation_metrics,
                (SELECT COUNT(*) FROM ml.fold_results)
                    AS fold_results,
                (SELECT COUNT(*) FROM ml.model_artifacts)
                    AS model_artifacts
        """).fetchone()

    return {
        "platform": "HOUSHBIN",
        "research_only": True,
        "statistics": result,
    }


from api.routes import research, models

app.include_router(research.router)
app.include_router(models.router)

from api.routes import contributions
app.include_router(contributions.router)

from api.routes import predictions
app.include_router(predictions.router)

# Authentication and identity management
from api.routes import auth

app.include_router(auth.router)
