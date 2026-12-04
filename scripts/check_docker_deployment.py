import getpass
import math
import httpx

BASE = "http://127.0.0.1:8080"

email = input("Administrator email: ")
password = getpass.getpass("Password: ")

with httpx.Client(
    base_url=BASE,
    headers={"Origin": BASE},
    timeout=30,
) as client:

    health = client.get("/api/v1/health")
    assert health.status_code == 200
    print("PASS: API health")

    denied = client.get("/api/v1/auth/admin/check")
    assert denied.status_code == 401
    print("PASS: Anonymous access denied")

    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )

    login.raise_for_status()
    print("PASS: Administrator login")

    try:
        admin = client.get("/api/v1/auth/admin/check")
        assert admin.status_code == 200
        print("PASS: Administrator authorization")

        prediction = client.post(
            "/api/v1/predictions/smile",
            json={
                "synthetic_confirmed": True,
                "age_years": 32,
                "sex": "female",
                "pre_sphere_d": -5.0,
                "pre_cylinder_d": -0.75,
                "pre_axis_deg": 180,
                "pre_iop_mmhg": 15,
                "pre_cct_um": 550,
                "pre_acd_mm": 3.2,
            },
        )

        prediction.raise_for_status()
        result = prediction.json()

        assert math.isfinite(result["predicted_se_d"])
        assert result["clinical_use"] is False

        print(
            "PASS: AI inference:",
            result["predicted_se_d"],
            "D",
        )

        template = client.get(
            "/api/v1/contributions/template?example=true"
        )
        template.raise_for_status()

        validation = client.post(
            "/api/v1/contributions/validate",
            files={
                "file": (
                    "synthetic.csv",
                    template.content,
                    "text/csv",
                )
            },
            data={"synthetic_confirmed": "true"},
        )

        validation.raise_for_status()
        report = validation.json()

        assert report["record_count"] == 3
        assert report["passed"] == 3
        assert report["persistent_storage"] is False

        print("PASS: Synthetic CSV validation")

    finally:
        logout = client.post("/api/v1/auth/logout")
        logout.raise_for_status()
        print("PASS: Logout")

    denied = client.get("/api/v1/auth/me")
    assert denied.status_code == 401
    print("PASS: Session invalidation")

print("\nALL DOCKER DEPLOYMENT CHECKS PASSED")
