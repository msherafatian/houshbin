import getpass
import os
from pathlib import Path

import psycopg

url = getpass.getpass("Paste Neon connection string: ")

with psycopg.connect(url, connect_timeout=15) as conn:
    result = conn.execute("""
        SELECT current_database(),
               current_user,
               version()
    """).fetchone()

    print("Database:", result[0])
    print("Role:", result[1])
    print("PostgreSQL:", result[2])

os.umask(0o077)

path = Path(".env.neon")

path.write_text(
    f"NEON_DATABASE_URL='{url}'\n"
)

path.chmod(0o600)

print("PASS: Neon connection established.")
print("Credentials saved securely to .env.neon")
