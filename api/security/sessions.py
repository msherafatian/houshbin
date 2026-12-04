import os
import hashlib
import secrets
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row
from pwdlib import PasswordHash

DATABASE_URL = os.getenv(
    "HOUSHBIN_DATABASE_URL",
    "dbname=houshbin"
)

COOKIE_NAME = "houshbin_session"
SESSION_HOURS = 12

password_hasher = PasswordHash.recommended()

DUMMY_HASH = password_hasher.hash(
    secrets.token_urlsafe(32)
)


@contextmanager
def identity_connection():
    with psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        connect_timeout=5,
    ) as connection:
        yield connection


def token_hash(token):
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def create_session(email, password):
    with identity_connection() as connection:
        user = connection.execute(
            """
            SELECT user_id, password_hash, is_active
            FROM identity.users
            WHERE email = %s
            """,
            (email.strip().lower(),),
        ).fetchone()

        stored_hash = (
            user["password_hash"]
            if user else DUMMY_HASH
        )

        valid = password_hasher.verify(
            password, stored_hash
        )

        if not user or not valid or not user["is_active"]:
            return None

        token = secrets.token_urlsafe(32)

        connection.execute(
            """
            INSERT INTO identity.sessions (
                user_id,
                token_hash,
                expires_at
            )
            VALUES (
                %s, %s,
                NOW() + (%s * INTERVAL '1 hour')
            )
            """,
            (
                user["user_id"],
                token_hash(token),
                SESSION_HOURS,
            ),
        )

        connection.execute(
            """
            UPDATE identity.users
            SET last_login_at = NOW()
            WHERE user_id = %s
            """,
            (user["user_id"],),
        )

        connection.execute(
            """
            INSERT INTO identity.audit_events (
                actor_user_id,
                event_type,
                outcome
            )
            VALUES (%s, 'login', 'success')
            """,
            (user["user_id"],),
        )

        return token


def get_session_user(token):
    if not token or len(token) > 128:
        return None

    with identity_connection() as connection:
        user = connection.execute(
            """
            SELECT
                u.user_id,
                u.email,
                u.display_name,
                u.email_verified,
                s.expires_at
            FROM identity.sessions s
            JOIN identity.users u
                ON u.user_id = s.user_id
            WHERE s.token_hash = %s
              AND s.revoked_at IS NULL
              AND s.expires_at > NOW()
              AND u.is_active = TRUE
            """,
            (token_hash(token),),
        ).fetchone()

        if not user:
            return None

        roles = connection.execute(
            """
            SELECT role_code
            FROM identity.user_roles
            WHERE user_id = %s
            ORDER BY role_code
            """,
            (user["user_id"],),
        ).fetchall()

        user["roles"] = [
            role["role_code"] for role in roles
        ]

        return user


def revoke_session(token):
    if not token or len(token) > 128:
        return

    with identity_connection() as connection:
        session = connection.execute(
            """
            UPDATE identity.sessions
            SET revoked_at = NOW()
            WHERE token_hash = %s
              AND revoked_at IS NULL
            RETURNING user_id
            """,
            (token_hash(token),),
        ).fetchone()

        if session:
            connection.execute(
                """
                INSERT INTO identity.audit_events (
                    actor_user_id,
                    event_type,
                    outcome
                )
                VALUES (%s, 'logout', 'success')
                """,
                (session["user_id"],),
            )
