import sqlite3
from pathlib import Path
from datetime import datetime, timezone

BACKEND_DIR = Path(__file__).resolve().parents[2]

DATABASE_PATH = BACKEND_DIR / "storage" / "documents.db"


def get_connection():

    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)

    connection.row_factory = sqlite3.Row

    return connection


def initialize_document_database():

    with get_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                stored_filename TEXT NOT NULL,
                file_path TEXT NOT NULL,
                total_pages INTEGER NOT NULL,
                total_chunks INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        
        
def register_document(
    document_id: str,
    filename: str,
    stored_filename: str,
    file_path: str,
    total_pages: int,
    total_chunks: int
):

    created_at = datetime.now(timezone.utc).isoformat()

    with get_connection() as connection:

        connection.execute("""
            INSERT INTO documents (
                id,
                filename,
                stored_filename,
                file_path,
                total_pages,
                total_chunks,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            document_id,
            filename,
            stored_filename,
            file_path,
            total_pages,
            total_chunks,
            created_at
        ))
        

def get_registered_documents() -> list[dict]:

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT
                id,
                filename,
                stored_filename,
                total_pages,
                total_chunks,
                created_at
            FROM documents
            ORDER BY created_at DESC
        """).fetchall()

    return [dict(row) for row in rows]


def get_document_by_id(document_id: str) -> dict | None:
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT id, filename, stored_filename, file_path,
                   total_pages, total_chunks, created_at
            FROM documents
            WHERE id = ?
            """,
            (document_id,)
        ).fetchone()

    return dict(row) if row else None


def delete_document_record(document_id: str) -> bool:
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM documents WHERE id = ?",
            (document_id,)
        )

    return cursor.rowcount > 0