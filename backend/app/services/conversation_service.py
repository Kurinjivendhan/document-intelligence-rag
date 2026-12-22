
import sqlite3
import uuid
import json

from pathlib import Path
from datetime import datetime, timezone


BACKEND_DIR = Path(__file__).resolve().parents[2]
DATABASE_PATH = BACKEND_DIR / "storage" / "conversations.db"


def get_connection():

    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


def initialize_database():

    with get_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                document_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        """)

     
        columns = [
            row["name"]
            for row in connection.execute(
                "PRAGMA table_info(conversations)"
            ).fetchall()
        ]

        if "document_ids" not in columns:
            connection.execute("""
                ALTER TABLE conversations
                ADD COLUMN document_ids TEXT
            """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,

                FOREIGN KEY (conversation_id)
                REFERENCES conversations(id)
                ON DELETE CASCADE
            )
        """)

        # Migrate existing single-document conversations
        connection.execute("""
            UPDATE conversations
            SET document_ids = json_array(document_id)
            WHERE document_ids IS NULL
        """)


def create_conversation(document_ids: str | list[str]) -> str:

    if isinstance(document_ids, str):
        document_ids = [document_ids]

    document_ids = list(dict.fromkeys(document_ids))

    if not document_ids or any(not item.strip() for item in document_ids):
        raise ValueError("At least one valid document ID is required")

    conversation_id = uuid.uuid4().hex
    current_time = datetime.now(timezone.utc).isoformat()

    with get_connection() as connection:

        connection.execute("""
            INSERT INTO conversations (
                id,
                document_id,
                document_ids,
                created_at,
                updated_at
            )
            VALUES (?, ?, ?, ?, ?)
        """, (
            conversation_id,
            document_ids[0],
            json.dumps(document_ids),
            current_time,
            current_time
        ))

    return conversation_id


def save_message(
    conversation_id: str,
    role: str,
    content: str
):

    if role not in ("user", "assistant"):
        raise ValueError("Invalid message role")

    current_time = datetime.now(timezone.utc).isoformat()

    with get_connection() as connection:

        cursor = connection.execute("""
            INSERT INTO messages (
                conversation_id,
                role,
                content,
                created_at
            )
            VALUES (?, ?, ?, ?)
        """, (
            conversation_id,
            role,
            content,
            current_time
        ))

        connection.execute("""
            UPDATE conversations
            SET updated_at = ?
            WHERE id = ?
        """, (
            current_time,
            conversation_id
        ))

        return cursor.lastrowid


def get_conversation_history(
    conversation_id: str,
    limit: int = 10
) -> list[dict]:

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT role, content, created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY id DESC
            LIMIT ?
        """, (
            conversation_id,
            limit
        )).fetchall()

    history = [dict(row) for row in rows]
    history.reverse()

    return history


def get_conversation_document_ids(
    conversation_id: str
) -> list[str] | None:

    with get_connection() as connection:

        row = connection.execute("""
            SELECT document_ids, document_id
            FROM conversations
            WHERE id = ?
        """, (conversation_id,)).fetchone()

    if row is None:
        return None

    if row["document_ids"]:
        return json.loads(row["document_ids"])

    return [row["document_id"]]



def get_conversation_document_id(
    conversation_id: str
) -> str | None:

    document_ids = get_conversation_document_ids(conversation_id)

    return document_ids[0] if document_ids else None
