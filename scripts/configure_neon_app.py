import os
import secrets
import shlex
from pathlib import Path

import certifi
import psycopg
from psycopg import sql
from psycopg.conninfo import make_conninfo

owner_url = os.environ["NEON_DATABASE_URL"]
password = secrets.token_hex(32)
role = "houshbin_app"

with psycopg.connect(
    owner_url,
    sslmode="verify-full",
    sslrootcert=certifi.where(),
) as conn:

    exists = conn.execute(
        "SELECT 1 FROM pg_roles WHERE rolname = %s",
        (role,),
    ).fetchone()

    if exists:
        raise RuntimeError(
            "Application role already exists. "
            "Inspect before proceeding."
        )

    conn.execute(
        sql.SQL("CREATE ROLE {} LOGIN PASSWORD {}")
        .format(
            sql.Identifier(role),
            sql.Literal(password),
        )
    )

    conn.execute("""
        GRANT CONNECT ON DATABASE neondb
        TO houshbin_app
    """)

    conn.execute("""
        GRANT USAGE ON SCHEMA
        registry, raw, quality, research, ml, identity
        TO houshbin_app
    """)

    conn.execute("""
        GRANT SELECT ON ALL TABLES IN SCHEMA
        registry, raw, quality, research, ml
        TO houshbin_app
    """)

    conn.execute("""
        GRANT SELECT ON
        identity.users,
        identity.user_roles,
        identity.sessions,
        identity.login_rate_limits
        TO houshbin_app
    """)

    conn.execute("""
        GRANT UPDATE (last_login_at)
        ON identity.users TO houshbin_app
    """)

    conn.execute("""
        GRANT INSERT ON identity.sessions
        TO houshbin_app
    """)

    conn.execute("""
        GRANT UPDATE (revoked_at)
        ON identity.sessions TO houshbin_app
    """)

    conn.execute("""
        GRANT INSERT ON identity.audit_events
        TO houshbin_app
    """)

    conn.execute("""
        GRANT INSERT, UPDATE
        ON identity.login_rate_limits
        TO houshbin_app
    """)

app_url = make_conninfo(
    owner_url,
    user=role,
    password=password,
    sslmode="verify-full",
    sslrootcert=certifi.where(),
)

os.umask(0o077)

path = Path(".env.neon.app")

path.write_text(
    "HOUSHBIN_DATABASE_URL="
    + shlex.quote(app_url)
    + "\n"
)

path.chmod(0o600)

with psycopg.connect(app_url) as conn:
    result = conn.execute("""
        SELECT current_user,
               rolsuper,
               rolcreatedb,
               rolcreaterole
        FROM pg_roles
        WHERE rolname = current_user
    """).fetchone()

    print("Application identity:", result)

    assert result == (
        "houshbin_app", False, False, False
    )

    count = conn.execute(
        "SELECT COUNT(*) FROM raw.records"
    ).fetchone()[0]

    assert count == 165

    print("PASS: Restricted database access")

print("Credentials saved to .env.neon.app")
