import csv
import hashlib
import json
import io
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

PROJECT_ROOT = Path(__file__).resolve().parents[1]

DATA_FILE = (
    PROJECT_ROOT
    / "data/raw/k34rvfw3dg-2/sample.csv"
)

SOURCE_NAME = "Mendeley Refractive Surgery Dataset"
SOURCE_URL = "https://data.mendeley.com/datasets/k34rvfw3dg/2"
DATASET_VERSION = "2"


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def main():

    if not DATA_FILE.is_file():
        raise FileNotFoundError(DATA_FILE)

    file_bytes = DATA_FILE.read_bytes()
    file_checksum = sha256(file_bytes)

    reader = csv.DictReader(
        io.StringIO(
            file_bytes.decode("utf-8-sig"),
            newline=""
        )
    )

    headers = reader.fieldnames

    if not headers or len(headers) != len(set(headers)):
        raise ValueError("Invalid or duplicate CSV headers")

    records = list(reader)

    if any(
        None in row or None in row.values()
        for row in records
    ):
        raise ValueError("Inconsistent CSV row structure")

    print(f"Dataset: {DATA_FILE.name}")
    print(f"Records: {len(records)}")
    print(f"Columns: {len(headers)}")
    print(f"SHA-256: {file_checksum}")

    with psycopg.connect("dbname=houshbin") as conn:
        with conn.cursor() as cur:

            cur.execute(
                """
                SELECT source_id
                FROM registry.data_sources
                WHERE source_url = %s
                  AND dataset_version = %s
                """,
                (SOURCE_URL, DATASET_VERSION)
            )

            existing_source = cur.fetchone()

            if existing_source:
                source_id = existing_source[0]
            else:
                cur.execute(
                    """
                    INSERT INTO registry.data_sources
                    (
                        name,
                        source_url,
                        dataset_version,
                        description
                    )
                    VALUES (%s, %s, %s, %s)
                    RETURNING source_id
                    """,
                    (
                        SOURCE_NAME,
                        SOURCE_URL,
                        DATASET_VERSION,
                        "Ophthalmic refractive surgery data"
                    )
                )

                source_id = cur.fetchone()[0]

            cur.execute(
                """
                INSERT INTO registry.import_batches
                (
                    source_id,
                    filename,
                    file_checksum,
                    record_count,
                    status
                )
                VALUES (%s, %s, %s, %s, 'pending')
                ON CONFLICT (source_id, file_checksum)
                DO NOTHING
                RETURNING batch_id
                """,
                (
                    source_id,
                    DATA_FILE.name,
                    file_checksum,
                    len(records)
                )
            )

            batch = cur.fetchone()

            if batch is None:
                print("Dataset already imported.")
                return

            batch_id = batch[0]

            for row_number, record in enumerate(
                records, start=1
            ):

                canonical = json.dumps(
                    record,
                    sort_keys=True,
                    ensure_ascii=False,
                    separators=(",", ":")
                ).encode("utf-8")

                record_checksum = sha256(canonical)

                cur.execute(
                    """
                    INSERT INTO raw.records
                    (
                        batch_id,
                        row_number,
                        original_data,
                        record_checksum
                    )
                    VALUES (%s, %s, %s, %s)
                    """,
                    (
                        batch_id,
                        row_number,
                        Jsonb(record),
                        record_checksum
                    )
                )

            cur.execute(
                """
                UPDATE registry.import_batches
                SET status = 'imported'
                WHERE batch_id = %s
                """,
                (batch_id,)
            )

    print(f"Batch ID: {batch_id}")
    print(f"Successfully imported {len(records)} records.")
    print("HOUSHBIN ingestion completed.")


if __name__ == "__main__":
    main()
