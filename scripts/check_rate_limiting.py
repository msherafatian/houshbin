import uuid
import httpx

BASE = "http://127.0.0.1:8080"

email = f"security-test-{uuid.uuid4().hex}@example.invalid"

with httpx.Client(
    base_url=BASE,
    headers={"Origin": BASE},
    timeout=30,
) as client:

    results = []

    for attempt in range(1, 7):
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": email,
                "password": "invalid-test-password",
            },
        )

        results.append(response.status_code)

        print(
            f"Attempt {attempt}: "
            f"HTTP {response.status_code}"
        )

    expected = [401, 401, 401, 401, 401, 429]

    assert results == expected, (
        f"Unexpected results: {results}"
    )

    print("\nPASS: Login rate limiting operational")
