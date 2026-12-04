import hashlib
from pathlib import Path

from api.database import get_connection
from api.security.sessions import identity_connection


with get_connection() as conn:
    assert conn.pgconn.ssl_in_use

    result = conn.execute("""
        SELECT current_user AS role,
               current_database() AS database
    """).fetchone()

    print("Database:", result["database"])
    print("Role:", result["role"])
    print("TLS:", conn.pgconn.ssl_in_use)

    readonly = conn.execute(
        "SHOW transaction_read_only"
    ).fetchone()

    assert readonly["transaction_read_only"] == "on"

    print("PASS: Read-only research connection")

    artifact = conn.execute("""
        SELECT storage_uri, file_checksum
        FROM ml.model_artifacts
        WHERE status = 'experimental'
    """).fetchall()

    assert len(artifact) == 1

    record = artifact[0]
    path = Path(record["storage_uri"])

    local_checksum = hashlib.sha256(
        path.read_bytes()
    ).hexdigest()

    print("Local checksum:", local_checksum)
    print("Cloud checksum:", record["file_checksum"])

    assert local_checksum == record["file_checksum"]

    print("PASS: Model artifact integrity")


with identity_connection() as conn:
    assert conn.pgconn.ssl_in_use

    count = conn.execute("""
        SELECT COUNT(*) AS total
        FROM identity.users
    """).fetchone()

    print("Cloud user accounts:", count["total"])
    print("PASS: Authentication connection")


from api.routes.predictions import load_model

bundle = load_model()

print("Model version:", bundle["metadata"]["model_version"])
print("PASS: Cloud-connected model loading")

print("ALL CLOUD BACKEND CHECKS PASSED")
