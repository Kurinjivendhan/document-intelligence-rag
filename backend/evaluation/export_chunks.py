
import json
from pathlib import Path

from app.services.vector_store import collection

OUTPUT_DIR = Path(__file__).resolve().parent
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

DOCUMENT_IDS = [
    "1f75688ae553467fbd04521b50c27d6c",
    "bf0ca0f413d942cfbe95ce4aa41761b5",
]

chunks = []

for document_id in DOCUMENT_IDS:
    records = collection.get(
        where={"document_id": document_id},
        include=["documents", "metadatas"]
    )

    for chunk_id, document, metadata in zip(
        records["ids"],
        records["documents"],
        records["metadatas"]
    ):
        chunks.append({
            "chunk_id": chunk_id,
            "document_id": document_id,
            "text": document,
            "metadata": metadata
        })

output_file = OUTPUT_DIR / "chunks.json"

with open(output_file, "w", encoding="utf-8") as file:
    json.dump(chunks, file, indent=2, ensure_ascii=False)

print(f"Exported {len(chunks)} chunks from {len(DOCUMENT_IDS)} documents")
print(f"Saved to: {output_file}")

for chunk in chunks:
    print(
        f"Document: {chunk['document_id']} | "
        f"Chunk: {chunk['metadata']['chunk_index']} | "
        f"ID: {chunk['chunk_id']}"
    )
