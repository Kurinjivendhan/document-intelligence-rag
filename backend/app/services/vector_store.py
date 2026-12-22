
import chromadb
import uuid

from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[2]

CHROMA_PATH = BACKEND_DIR / "storage" / "chroma_db"


client = chromadb.PersistentClient(
    path=str(CHROMA_PATH)
)


collection = client.get_or_create_collection(
    name="document_chunks",
    metadata={
        "hnsw:space": "cosine"
    }
)


def store_chunks(
    chunks: list[dict],
    embeddings: list[list[float]]
) -> list[str]:

    if len(chunks) != len(embeddings):
        raise ValueError(
            "Number of chunks and embeddings must match"
        )

    if not chunks:
        return []

    ids = []

    for index in range(len(chunks)):

        if len(embeddings[index]) != 768:
            raise ValueError(
                "Expected embedding dimensions: 768"
            )

        ids.append(uuid.uuid4().hex)

    documents = [
        chunk["text"]
        for chunk in chunks
    ]

    metadatas = [
    {
        "filename": chunk["filename"],
        "document_id": chunk.get("document_id", "test-document"),
        "page_number": chunk["page_number"],
        "chunk_index": chunk["chunk_index"]
    }
    for chunk in chunks
]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )

    return ids
