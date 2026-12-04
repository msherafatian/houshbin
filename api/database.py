import os
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row


DATABASE_URL = os.getenv(
    "HOUSHBIN_DATABASE_URL",
    "dbname=houshbin"
)


@contextmanager
def get_connection():
    with psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        connect_timeout=5,
    ) as conn:
        conn.execute("SET TRANSACTION READ ONLY")
        yield conn
