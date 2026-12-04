from fastapi import Depends
from api.routes.auth import require_admin, require_origin

import csv
import io
import math
import re
from collections import Counter

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
)
from fastapi.responses import Response


router = APIRouter(
    prefix="/api/v1/contributions",
    tags=["Data Contributions"],
)

MAX_FILE_SIZE = 2 * 1024 * 1024
MAX_ROWS = 10000
MAX_REPORTED_ISSUES = 1000

FIELDS = [
    "patient_id",
    "age_years",
    "sex",
    "laterality",
    "procedure",
    "pre_sphere_d",
    "pre_cylinder_d",
    "pre_axis_deg",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm",
    "pre_k1_d",
    "pre_k2_d",
    "ablation_depth_um",
    "followup_days",
    "post_sphere_d",
    "post_cylinder_d",
    "post_axis_deg",
    "post_ucva_logmar",
    "post_bcva_logmar",
]

REQUIRED = {
    "patient_id",
    "age_years",
    "sex",
    "laterality",
    "procedure",
    "pre_sphere_d",
    "pre_cylinder_d",
    "pre_axis_deg",
    "followup_days",
    "post_sphere_d",
    "post_cylinder_d",
    "post_axis_deg",
}

# Provisional research screening ranges.
# These are not clinically validated eligibility criteria.
RANGES = {
    "age_years": (0, 120),
    "pre_sphere_d": (-40, 40),
    "pre_cylinder_d": (-20, 20),
    "pre_axis_deg": (0, 180),
    "pre_iop_mmhg": (0, 100),
    "pre_cct_um": (200, 1000),
    "pre_acd_mm": (0.5, 8),
    "pre_k1_d": (20, 80),
    "pre_k2_d": (20, 80),
    "ablation_depth_um": (0, 300),
    "followup_days": (1, 36500),
    "post_sphere_d": (-40, 40),
    "post_cylinder_d": (-20, 20),
    "post_axis_deg": (0, 180),
    "post_ucva_logmar": (-0.5, 3),
    "post_bcva_logmar": (-0.5, 3),
}

CATEGORIES = {
    "sex": {"male", "female", "other", "unknown"},
    "laterality": {"right", "left"},
    "procedure": {"SMILE", "LASIK", "LASEK", "PRK", "ICL"},
}

SYNTHETIC_ROWS = [
    [
        "DEMO001", 32, "female", "right", "SMILE",
        -5, -0.75, 180, 15, 550, 3.2,
        43.1, 44.2, "", 1460,
        -0.25, -0.5, 175, 0.0, -0.1,
    ],
    [
        "DEMO001", 32, "female", "left", "SMILE",
        -4.5, -1, 170, 16, 545, 3.3,
        43.0, 44.1, "", 1460,
        0, -0.25, 165, 0.0, -0.1,
    ],
    [
        "DEMO002", 28, "male", "right", "LASIK",
        -3.5, -0.5, 90, 14, 560, 3.4,
        42.5, 43.0, 65, 365,
        -0.25, 0, 90, 0.1, 0.0,
    ],
]


@router.get("/schema")
def contribution_schema():
    return {
        "schema_version": "1.0.0",
        "mode": "synthetic_preview",
        "fields": FIELDS,
        "required_fields": sorted(REQUIRED),
        "categories": {
            key: sorted(values)
            for key, values in CATEGORIES.items()
        },
        "screening_ranges": RANGES,
        "max_file_size_bytes": MAX_FILE_SIZE,
        "max_rows": MAX_ROWS,
        "persistent_storage": False,
        "clinical_use": False,
    }


@router.get("/template")
def download_template(example: bool = False):
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(FIELDS)

    if example:
        writer.writerows(SYNTHETIC_ROWS)

    filename = (
        "houshbin_synthetic_example.csv"
        if example
        else "houshbin_contribution_template.csv"
    )

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition":
                f'attachment; filename="{filename}"'
        },
    )


@router.post("/validate", dependencies=[Depends(require_admin), Depends(require_origin)])
async def validate_contribution(
    file: UploadFile = File(...),
    synthetic_confirmed: bool = Form(False),
):
    try:
        if not synthetic_confirmed:
            raise HTTPException(
                status_code=400,
                detail="Only synthetic data is permitted.",
            )

        if not (file.filename or "").lower().endswith(".csv"):
            raise HTTPException(
                status_code=400,
                detail="Only CSV files are supported.",
            )

        content = await file.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the 2 MB limit.",
            )

        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=400,
                detail="CSV must use UTF-8 encoding.",
            )

        reader = csv.DictReader(
            io.StringIO(text, newline=""),
            strict=True,
        )

        headers = reader.fieldnames or []

        if not headers:
            raise HTTPException(
                status_code=400,
                detail="CSV header is missing.",
            )

        if len(headers) != len(set(headers)):
            raise HTTPException(
                status_code=400,
                detail="Duplicate column names detected.",
            )

        missing = REQUIRED - set(headers)
        unexpected = set(headers) - set(FIELDS)

        if missing or unexpected:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "CSV schema mismatch.",
                    "missing_required_columns": sorted(missing),
                    "unexpected_columns": sorted(unexpected),
                },
            )

        issues = []
        severity_counts = Counter()
        record_status = Counter()
        seen_rows = set()
        row_count = 0

        for row_count, row in enumerate(reader, start=1):
            if row_count > MAX_ROWS:
                raise HTTPException(
                    status_code=413,
                    detail="Maximum record count exceeded.",
                )

            row_severities = set()

            def add_issue(field, severity, message):
                severity_counts[severity] += 1
                row_severities.add(severity)

                if len(issues) < MAX_REPORTED_ISSUES:
                    issues.append({
                        "record": row_count,
                        "field": field,
                        "severity": severity,
                        "message": message,
                    })

            if None in row or any(
                value is None for value in row.values()
            ):
                add_issue(
                    "record",
                    "error",
                    "Incorrect number of CSV fields.",
                )
                record_status["invalid"] += 1
                continue

            values = {
                key: value.strip()
                for key, value in row.items()
            }

            for field in REQUIRED:
                if not values.get(field):
                    add_issue(
                        field,
                        "error",
                        "Required value is missing.",
                    )

            patient_id = values.get("patient_id", "")

            if patient_id and not re.fullmatch(
                r"DEMO[0-9]{3,12}",
                patient_id,
            ):
                add_issue(
                    "patient_id",
                    "error",
                    "Use synthetic identifiers such as DEMO001.",
                )

            for field, allowed in CATEGORIES.items():
                value = values.get(field, "")

                if value and value not in allowed:
                    add_issue(
                        field,
                        "error",
                        "Unsupported categorical value.",
                    )

            for field, bounds in RANGES.items():
                value = values.get(field, "")

                if not value:
                    continue

                try:
                    number = float(value)
                except ValueError:
                    add_issue(
                        field,
                        "error",
                        "Expected a numerical value.",
                    )
                    continue

                if not math.isfinite(number):
                    add_issue(
                        field,
                        "error",
                        "Numerical value must be finite.",
                    )
                    continue

                if field in {
                    "age_years",
                    "followup_days",
                } and not number.is_integer():
                    add_issue(
                        field,
                        "error",
                        "Expected a whole number.",
                    )

                if not bounds[0] <= number <= bounds[1]:
                    add_issue(
                        field,
                        "error",
                        "Outside provisional screening range.",
                    )

            fingerprint = tuple(
                values.get(field, "")
                for field in FIELDS
            )

            if fingerprint in seen_rows:
                add_issue(
                    "record",
                    "warning",
                    "Exact duplicate record detected.",
                )

            seen_rows.add(fingerprint)

            if "error" in row_severities:
                record_status["invalid"] += 1
            elif "warning" in row_severities:
                record_status["flagged"] += 1
            else:
                record_status["passed"] += 1

        if row_count == 0:
            raise HTTPException(
                status_code=400,
                detail="CSV contains no data records.",
            )

        total_issues = sum(severity_counts.values())

        return {
            "schema_version": "1.0.0",
            "mode": "synthetic_preview",
            "record_count": row_count,
            "passed": record_status["passed"],
            "flagged": record_status["flagged"],
            "invalid": record_status["invalid"],
            "total_issues": total_issues,
            "severity_counts": dict(severity_counts),
            "issues": issues,
            "issues_truncated":
                total_issues > len(issues),
            "persistent_storage": False,
            "clinical_use": False,
        }

    except csv.Error:
        raise HTTPException(
            status_code=400,
            detail="Malformed CSV file.",
        )

    finally:
        await file.close()
