import math

import pytest

from fastapi.testclient import TestClient
from api.main import app


import os

client = TestClient(app)

test_session = os.environ.get("HOUSHBIN_TEST_SESSION")

if not test_session:
    raise RuntimeError("Test session required.")

client.cookies.set("houshbin_session", test_session)
client.headers.update({
    "Origin": "http://127.0.0.1:5173"
})



@pytest.mark.parametrize(
    "endpoint",
    [
        "/",
        "/api/v1/health",
        "/api/v1/overview",
        "/api/v1/datasets",
        "/api/v1/integrity",
        "/api/v1/outcomes",
        "/api/v1/models",
        "/api/v1/experiments",
        "/api/v1/contributions/schema",
        "/api/v1/contributions/template",
        "/api/v1/predictions/model",
    ],
)
def test_endpoint_availability(endpoint):
    response = client.get(endpoint)

    assert response.status_code == 200, (
        f"{endpoint}: {response.text}"
    )


def test_database_connection():
    response = client.get("/api/v1/health")
    data = response.json()

    assert response.status_code == 200
    assert data["database_connected"] is True
    assert data["database"] == "houshbin"


def test_research_overview():
    response = client.get("/api/v1/overview")

    assert response.status_code == 200

    stats = response.json()["statistics"]

    assert stats["raw_records"] == 165
    assert stats["research_observations"] == 55
    assert stats["measurements"] == 165
    assert stats["quality_issues"] == 461
    assert stats["experiments"] == 3
    assert stats["model_configurations"] == 13
    assert stats["evaluation_metrics"] == 44
    assert stats["fold_results"] == 450
    assert stats["model_artifacts"] == 1


def test_dataset_catalogue():
    response = client.get("/api/v1/datasets")

    assert response.status_code == 200

    datasets = response.json()["datasets"]

    assert len(datasets) == 1
    assert datasets[0]["imported_records"] == 165
    assert datasets[0]["dataset_version"] == "2"
    assert datasets[0]["license"] == "CC BY 4.0"


def test_data_integrity():
    response = client.get("/api/v1/integrity")

    assert response.status_code == 200

    data = response.json()

    assessments = {
        row["status"]: row["record_count"]
        for row in data["assessments"]
    }

    assert assessments.get("accepted", 0) == 0
    assert assessments["flagged"] == 55
    assert assessments["quarantined"] == 110

    assert sum(
        row["issue_count"]
        for row in data["issues"]
    ) == 461


def test_refractive_outcomes():
    response = client.get("/api/v1/outcomes")

    assert response.status_code == 200

    data = response.json()

    assert data["procedure"] == "SMILE"
    assert data["research_only"] is True

    measurements = {
        row["timepoint"]: row
        for row in data["measurements"]
    }

    assert len(measurements) == 3

    for row in measurements.values():
        assert row["observation_count"] == 55

    assert float(
        measurements["4_years"]["mean_se_d"]
    ) == pytest.approx(-0.4977, abs=0.0001)


def test_model_registry():
    response = client.get("/api/v1/models")

    assert response.status_code == 200

    models = response.json()["models"]

    assert len(models) == 13

    assert all(
        row["clinical_use"] is False
        for row in models
    )

    assert all(
        row["patient_independence_verified"] is False
        for row in models
    )

    best_mae = min(
        float(row["mae"])
        for row in models
        if row["mae"] is not None
    )

    assert best_mae == pytest.approx(
        0.5227,
        abs=0.0001,
    )


def test_experiment_registry():
    response = client.get("/api/v1/experiments")

    assert response.status_code == 200

    experiments = response.json()["experiments"]

    assert len(experiments) == 3

    assert sum(
        row["model_configurations"]
        for row in experiments
    ) == 13

    configured_fits = sum(
        row["model_configurations"]
        * row["cv_folds"]
        * row["cv_repeats"]
        for row in experiments
    )

    assert configured_fits == 650


def synthetic_csv():
    response = client.get(
        "/api/v1/contributions/template?example=true"
    )

    assert response.status_code == 200

    return response.content


def upload_csv(content, confirmed="true"):
    return client.post(
        "/api/v1/contributions/validate",
        files={
            "file": (
                "synthetic.csv",
                content,
                "text/csv",
            )
        },
        data={
            "synthetic_confirmed": confirmed,
        },
    )


def test_valid_csv_upload():
    response = upload_csv(synthetic_csv())

    assert response.status_code == 200

    report = response.json()

    assert report["record_count"] == 3
    assert report["passed"] == 3
    assert report["invalid"] == 0
    assert report["total_issues"] == 0
    assert report["persistent_storage"] is False


def test_upload_requires_confirmation():
    response = upload_csv(
        synthetic_csv(),
        confirmed="false",
    )

    assert response.status_code == 400


def test_invalid_csv_schema():
    response = upload_csv(
        b"unknown_column\n123\n"
    )

    assert response.status_code == 422


def test_invalid_numerical_value():
    content = synthetic_csv().replace(
        b"DEMO001,32,",
        b"DEMO001,999,",
        1,
    )

    response = upload_csv(content)

    assert response.status_code == 200

    report = response.json()

    assert report["invalid"] == 1

    assert any(
        issue["field"] == "age_years"
        for issue in report["issues"]
    )


def test_duplicate_detection():
    lines = synthetic_csv().splitlines()

    content = b"\n".join(
        lines + [lines[1]]
    ) + b"\n"

    response = upload_csv(content)

    assert response.status_code == 200

    report = response.json()

    assert report["record_count"] == 4
    assert report["flagged"] == 1


def test_upload_does_not_change_database():
    before = client.get(
        "/api/v1/overview"
    ).json()["statistics"]

    response = upload_csv(synthetic_csv())

    assert response.status_code == 200

    after = client.get(
        "/api/v1/overview"
    ).json()["statistics"]

    assert before == after


def prediction_input():
    return {
        "synthetic_confirmed": True,
        "age_years": 32,
        "sex": "female",
        "pre_sphere_d": -5,
        "pre_cylinder_d": -0.75,
        "pre_axis_deg": 180,
        "pre_iop_mmhg": 15,
        "pre_cct_um": 550,
        "pre_acd_mm": 3.2,
    }


def test_model_metadata():
    response = client.get(
        "/api/v1/predictions/model"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["model_version"] == "1.0.0"
    assert data["training_observations"] == 55
    assert data["clinical_use"] is False


def test_actual_prediction():
    response = client.post(
        "/api/v1/predictions/smile",
        json=prediction_input(),
    )

    assert response.status_code == 200

    data = response.json()

    assert math.isfinite(data["predicted_se_d"])
    assert data["clinical_use"] is False
    assert data["research_only"] is True
    assert data["prediction_interval"] is None


def test_prediction_reproducibility():
    payload = prediction_input()

    first = client.post(
        "/api/v1/predictions/smile",
        json=payload,
    )

    second = client.post(
        "/api/v1/predictions/smile",
        json=payload,
    )

    assert first.status_code == 200
    assert second.status_code == 200

    assert (
        first.json()["predicted_se_d"]
        == second.json()["predicted_se_d"]
    )


def test_prediction_input_sensitivity():
    payload = prediction_input()

    first = client.post(
        "/api/v1/predictions/smile",
        json=payload,
    )

    payload["pre_sphere_d"] = -2

    second = client.post(
        "/api/v1/predictions/smile",
        json=payload,
    )

    assert first.status_code == 200
    assert second.status_code == 200

    assert (
        first.json()["predicted_se_d"]
        != second.json()["predicted_se_d"]
    )


@pytest.mark.parametrize(
    "field,value",
    [
        ("age_years", 999),
        ("pre_sphere_d", -100),
        ("pre_axis_deg", 500),
        ("pre_cct_um", 100),
        ("sex", "unsupported"),
        ("synthetic_confirmed", False),
    ],
)
def test_prediction_rejects_invalid_inputs(field, value):
    payload = prediction_input()
    payload[field] = value

    response = client.post(
        "/api/v1/predictions/smile",
        json=payload,
    )

    assert response.status_code == 422
