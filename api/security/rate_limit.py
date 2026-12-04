import hashlib

from api.security.sessions import identity_connection

WINDOW_MINUTES = 15
ACCOUNT_LIMIT = 5
IP_LIMIT = 20


def subject_hash(value):
    return hashlib.sha256(
        value.encode("utf-8")
    ).hexdigest()


def allow_login(email, ip_address):
    subjects = [
        (
            "account",
            subject_hash(email.strip().lower()),
            ACCOUNT_LIMIT,
        ),
        (
            "ip",
            subject_hash(ip_address),
            IP_LIMIT,
        ),
    ]

    allowed = True

    with identity_connection() as connection:
        for scope, digest, limit in subjects:
            result = connection.execute(
                """
                INSERT INTO identity.login_rate_limits AS limits (
                    scope,
                    subject_hash,
                    attempts,
                    window_started_at
                )
                VALUES (%s, %s, 1, NOW())

                ON CONFLICT (scope, subject_hash)
                DO UPDATE SET
                    attempts = CASE
                        WHEN limits.window_started_at
                            <= NOW() - INTERVAL '15 minutes'
                        THEN 1
                        ELSE LEAST(limits.attempts + 1, 1000000)
                    END,

                    window_started_at = CASE
                        WHEN limits.window_started_at
                            <= NOW() - INTERVAL '15 minutes'
                        THEN NOW()
                        ELSE limits.window_started_at
                    END

                RETURNING attempts
                """,
                (scope, digest),
            ).fetchone()

            if result["attempts"] > limit:
                allowed = False

    return allowed
