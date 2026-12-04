import getpass
import httpx

email = input("Administrator email: ")
password = getpass.getpass("Password: ")

with httpx.Client(
    base_url="http://127.0.0.1:8000",
    headers={
        "Origin": "http://127.0.0.1:5173"
    },
    timeout=15,
) as client:

    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )

    print("Login:", login.status_code)
    login.raise_for_status()

    me = client.get("/api/v1/auth/me")
    print("Session verification:", me.status_code)

    admin = client.get("/api/v1/auth/admin/check")
    print("Administrator authorization:", admin.status_code)

    token = client.cookies.get("houshbin_session")
    assert token, "Session cookie missing"

    logout = client.post("/api/v1/auth/logout")
    print("Logout:", logout.status_code)

    after = client.get("/api/v1/auth/me")
    print("Access after logout:", after.status_code)

    replay = httpx.get(
        "http://127.0.0.1:8000/api/v1/auth/me",
        cookies={"houshbin_session": token},
        timeout=15,
    )

    print("Revoked token rejection:", replay.status_code)

    assert me.status_code == 200
    assert admin.status_code == 200
    assert logout.status_code == 200
    assert after.status_code == 401
    assert replay.status_code == 401

    print("\nALL AUTHENTICATION CHECKS PASSED")
