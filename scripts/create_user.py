import argparse
import getpass
import os

import psycopg

from api.security.credentials import hash_password


parser = argparse.ArgumentParser(
    description="Create a HOUSHBIN user."
)

parser.add_argument(
    "--email",
    required=True,
)

parser.add_argument(
    "--name",
    required=True,
)

parser.add_argument(
    "--role",
    required=True,
    choices=[
        "researcher",
        "clinician",
        "reviewer",
        "admin",
    ],
)

args = parser.parse_args()

email = args.email.strip().lower()
display_name = args.name.strip()

if (
    email.count("@") != 1
    or not all(email.split("@"))
    or any(character.isspace() for character in email)
):
    raise SystemExit("Invalid email address.")

if not 1 <= len(display_name) <= 150:
    raise SystemExit("Invalid display name.")

password = getpass.getpass(
    "Enter password: "
)

confirmation = getpass.getpass(
    "Confirm password: "
)

if password != confirmation:
    raise SystemExit("Passwords do not match.")

try:
    password_hash = hash_password(password)
except ValueError as error:
    raise SystemExit(str(error))

database_url = os.environ.get(
    "HOUSHBIN_DATABASE_URL",
    "dbname=houshbin",
)

with psycopg.connect(database_url) as conn:

    existing = conn.execute(
        """
        SELECT user_id
        FROM identity.users
        WHERE email = %s
        """,
        (email,),
    ).fetchone()

    if existing:
        raise SystemExit(
            "An account already exists for this email."
        )

    user_id = conn.execute(
        """
        INSERT INTO identity.users (
            email,
            display_name,
            password_hash
        )
        VALUES (%s, %s, %s)
        RETURNING user_id
        """,
        (
            email,
            display_name,
            password_hash,
        ),
    ).fetchone()[0]

    conn.execute(
        """
        INSERT INTO identity.user_roles (
            user_id,
            role_code
        )
        VALUES (%s, %s)
        """,
        (user_id, args.role),
    )

    conn.execute(
        """
        INSERT INTO identity.audit_events (
            event_type,
            resource_type,
            resource_id,
            outcome
        )
        VALUES (
            'local_user_provisioning',
            'user',
            %s,
            'success'
        )
        """,
        (str(user_id),),
    )

print("\nHOUSHBIN account created.")
print("User ID:", user_id)
print("Email:", email)
print("Role:", args.role)
