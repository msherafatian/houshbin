from fastapi import APIRouter

from api.database import get_connection


router = APIRouter(
    prefix="/api/v1",
    tags=["Research"]
)


@router.get("/integrity")
def integrity():
    with get_connection() as conn:
        assessments = conn.execute("""
            SELECT
                a.status,
                COUNT(*) AS record_count
            FROM quality.record_assessments a
            JOIN quality.validation_runs v
                ON a.run_id = v.run_id
            WHERE v.status = 'completed'
            GROUP BY a.status
            ORDER BY a.status
        """).fetchall()

        issues = conn.execute("""
            SELECT
                r.rule_code,
                r.rule_name,
                r.severity,
                COUNT(*) AS issue_count
            FROM quality.issues i
            JOIN quality.validation_rules r
                ON i.rule_id = r.rule_id
            GROUP BY
                r.rule_code,
                r.rule_name,
                r.severity
            ORDER BY r.rule_code
        """).fetchall()

    return {
        "assessments": assessments,
        "issues": issues,
        "research_only": True,
    }


@router.get("/datasets")
def datasets():
    with get_connection() as conn:
        rows = conn.execute("""
            SELECT
                s.name,
                s.description,
                s.source_url,
                s.dataset_version,
                s.license,
                COUNT(DISTINCT b.batch_id)
                    AS import_batches,
                COALESCE(SUM(b.record_count), 0)
                    AS imported_records
            FROM registry.data_sources s
            LEFT JOIN registry.import_batches b
                ON s.source_id = b.source_id
            GROUP BY
                s.source_id,
                s.name,
                s.description,
                s.source_url,
                s.dataset_version,
                s.license
            ORDER BY s.name
        """).fetchall()

    return {"datasets": rows}


@router.get("/outcomes")
def outcomes():
    with get_connection() as conn:
        rows = conn.execute("""
            SELECT
                m.timepoint,
                COUNT(m.calculated_se_d)
                    AS observation_count,
                ROUND(AVG(m.calculated_se_d), 4)
                    AS mean_se_d,
                ROUND(
                    STDDEV_SAMP(m.calculated_se_d), 4
                ) AS sd_se_d,
                MIN(m.calculated_se_d) AS min_se_d,
                MAX(m.calculated_se_d) AS max_se_d
            FROM research.measurements m
            JOIN research.observations o
                ON m.observation_id = o.observation_id
            WHERE o.procedure_type = 'SMILE'
              AND o.mapping_version = 'mendeley-smile-1.0.0'
            GROUP BY m.timepoint
            ORDER BY CASE m.timepoint
                WHEN 'preoperative' THEN 1
                WHEN '1_week' THEN 2
                WHEN '4_years' THEN 3
                ELSE 4
            END
        """).fetchall()

    return {
        "procedure": "SMILE",
        "unit": "diopters",
        "measurements": rows,
        "patient_independence_verified": False,
        "research_only": True,
    }
