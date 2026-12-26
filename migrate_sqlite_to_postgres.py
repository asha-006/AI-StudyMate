
import sqlite3
import os
from datetime import datetime
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from sqlalchemy.engine import make_url


# Load PostgreSQL connection settings
load_dotenv(override=True)

url = make_url(os.getenv("DATABASE_URL"))

sqlite_path = Path("backend/progress.db")

# Convert SQLite datetime strings to Python datetime objects
def convert_datetime(value):
    if value is None:
        return None

    if isinstance(value, str):
        return datetime.fromisoformat(value)

    return value


# Read existing SQLite data
sqlite_conn = sqlite3.connect(sqlite_path)
sqlite_conn.row_factory = sqlite3.Row

try:
    users = sqlite_conn.execute(
        "SELECT * FROM users ORDER BY id"
    ).fetchall()

    documents = sqlite_conn.execute(
        "SELECT * FROM documents ORDER BY id"
    ).fetchall()

    activities = sqlite_conn.execute(
        "SELECT * FROM progress_activities ORDER BY id"
    ).fetchall()

    print("SQLite records:")
    print("Users:", len(users))
    print("Documents:", len(documents))
    print("Progress:", len(activities))

    # Connect to PostgreSQL
    with psycopg.connect(
        host=url.host,
        port=url.port,
        dbname=url.database,
        user=url.username,
        password=url.password
    ) as pg_conn:

        with pg_conn.cursor() as cur:

            # Prevent accidental duplicate migration
            for table in (
                "users",
                "documents",
                "progress_activities"
            ):
                cur.execute(
                    f"SELECT COUNT(*) FROM {table}"
                )

                if cur.fetchone()[0] != 0:
                    raise RuntimeError(
                        f"PostgreSQL table {table} is not empty. "
                        "Migration stopped."
                    )

            # Migrate users
            cur.executemany(
                """
                INSERT INTO users
                (id, full_name, email, hashed_password, created_at)
                VALUES (%s, %s, %s, %s, %s)
                """,
                [
                    (
                        r["id"],
                        r["full_name"],
                        r["email"],
                        r["hashed_password"],
                        convert_datetime(r["created_at"])
                    )
                    for r in users
                ]
            )

            # Migrate documents
            cur.executemany(
                """
                INSERT INTO documents
                (
                    id, user_id, original_filename,
                    stored_filename, file_path, upload_id,
                    total_pages, total_chunks, stored_chunks,
                    created_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                [
                    (
                        r["id"],
                        r["user_id"],
                        r["original_filename"],
                        r["stored_filename"],
                        r["file_path"],
                        r["upload_id"],
                        r["total_pages"],
                        r["total_chunks"],
                        r["stored_chunks"],
                        convert_datetime(r["created_at"])
                    )
                    for r in documents
                ]
            )

            # Migrate progress activities
            cur.executemany(
                """
                INSERT INTO progress_activities
                (
                    id, user_id, activity_type,
                    description, score, total, created_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                [
                    (
                        r["id"],
                        r["user_id"],
                        r["activity_type"],
                        r["description"],
                        r["score"],
                        r["total"],
                        convert_datetime(r["created_at"])
                    )
                    for r in activities
                ]
            )

            # Synchronize PostgreSQL ID sequences
            for table in (
                "users",
                "documents",
                "progress_activities"
            ):
                cur.execute(
                    f"""
                    SELECT setval(
                        pg_get_serial_sequence('{table}', 'id'),
                        COALESCE(MAX(id), 1),
                        MAX(id) IS NOT NULL
                    )
                    FROM {table}
                    """
                )

    print("\nMigration completed successfully!")
    print("Users migrated:", len(users))
    print("Documents migrated:", len(documents))
    print("Progress migrated:", len(activities))

finally:
    sqlite_conn.close()
