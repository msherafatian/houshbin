import os
from contextlib import contextmanager

import certifi
import psycopg
from psycopg.rows import dict_row
from psycopg.conninfo import conninfo_to_dict


def connect_database():
    database_url = os.getenv(
        "HOUSHBIN_DATABASE_URL",
        "dbname=houshbin",
    )

    settings = conninfo_to_dict(database_url)

    host = settings.get("host", "")

    options = {
        "row_factory": dict_row,
        "connect_timeout": 15,
    }

    if host.endswith(".neon.tech"):
        options.update({
            "sslmode": "verify-full",
            "sslrootcert": certifi.where(),
        })

    elif os.getenv("VERCEL") == "1":
        raise RuntimeError(
            "Expected a Neon database connection."
        )

    return psycopg.connect(
        database_url,
        **options,
    )


@contextmanager
def get_connection():
    with connect_database() as conn:
        conn.execute("SET TRANSACTION READ ONLY")
        yield conn
