import os
import psycopg

url = os.environ["HOUSHBIN_DATABASE_URL"]

checks = [
    ("Read research records",
     "SELECT COUNT(*) FROM raw.records", True),

    ("Modify research records",
     "UPDATE raw.records SET row_number = row_number WHERE FALSE",
     False),

    ("Delete research records",
     "DELETE FROM raw.records WHERE FALSE", False),

    ("Create research tables",
     "CREATE TABLE research.permission_test (id integer)",
     False),

    ("Read authentication records",
     "SELECT COUNT(*) FROM identity.users", True),

    ("Delete user accounts",
     "DELETE FROM identity.users WHERE FALSE", False),
]

for name, statement, allowed in checks:
    with psycopg.connect(url) as conn:
        try:
            conn.execute(statement)
            permitted = True
        except psycopg.errors.InsufficientPrivilege:
            permitted = False
        finally:
            conn.rollback()

        assert permitted == allowed, f"FAIL: {name}"
        print(f"PASS: {name}")

print("All permission checks passed.")
