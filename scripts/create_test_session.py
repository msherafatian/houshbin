import getpass
import httpx
import json
import os
from pathlib import Path

email = input("Administrator email: ")
password = getpass.getpass("Password: ")

response = httpx.post(
    "http://127.0.0.1:8000/api/v1/auth/login",
    headers={"Origin": "http://127.0.0.1:5173"},
    json={"email": email, "password": password},
    timeout=15,
)

response.raise_for_status()

assert "admin" in response.json()["user"]["roles"]

token = response.cookies.get("houshbin_session")
assert token, "Session cookie missing"

os.umask(0o077)

path = Path(".env.test")
path.write_text(f"HOUSHBIN_TEST_SESSION={token}\n")
path.chmod(0o600)

print("Temporary test session created.")
