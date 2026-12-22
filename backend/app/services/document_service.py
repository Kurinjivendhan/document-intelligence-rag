
from pathlib import Path

from app.services.document_registry import (
    get_registered_documents,
    get_document_by_id,
    delete_document_record
)
from app.services.vector_store import collection


BACKEND_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = (BACKEND_DIR / "storage" / "uploads").resolve()


def get_all_documents() -> list[dict]:
    documents = get_registered_documents()

    return [
        {
            "document_id": document["id"],
            "filename": document["filename"],
            "chunk_count": document["total_chunks"],
            "indexed_pages": document["total_pages"],
            "created_at": document["created_at"]
        }
        for document in documents
    ]


def get_document_file(document_id: str) -> dict | None:
    document = get_document_by_id(document_id)

    if not document:
        return None

    file_path = Path(document["file_path"]).resolve()

    if not file_path.is_relative_to(UPLOAD_DIR):
        raise ValueError("Unsafe document file path")

    if not file_path.is_file():
        raise FileNotFoundError("Original PDF file not found")

    if file_path.suffix.lower() != ".pdf":
        raise ValueError("Invalid document file type")

    return {
        "file_path": file_path,
        "filename": document["filename"]
    }


def delete_document(document_id: str) -> dict:
    document = get_document_by_id(document_id)

    if not document:
        return {
            "success": False,
            "message": "Document not found"
        }

    file_path = Path(document["file_path"]).resolve()

    if not file_path.is_relative_to(UPLOAD_DIR):
        raise ValueError("Unsafe document file path")

    collection.delete(where={"document_id": document_id})

    if file_path.exists():
        file_path.unlink()

    delete_document_record(document_id)

    return {
        "success": True,
        "message": "Document deleted successfully",
        "document_id": document_id,
        "filename": document["filename"]
    }
