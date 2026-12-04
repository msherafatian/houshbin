import os
import certifi
import psycopg

print("Certificate bundle:", certifi.where())

with psycopg.connect(
    os.environ["NEON_DATABASE_URL"],
    sslmode="verify-full",
    sslrootcert=certifi.where(),
    connect_timeout=15,
) as conn:

    print("Database:", conn.info.dbname)
    print("TLS active:", conn.pgconn.ssl_in_use)

    assert conn.pgconn.ssl_in_use

    count = conn.execute(
        "SELECT COUNT(*) FROM raw.records"
    ).fetchone()[0]

    print("Research records:", count)
    print("PASS: Verified encrypted connection")
