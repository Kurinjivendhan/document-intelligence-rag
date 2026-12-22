
from app.services.embedding_service import generate_embedding

from app.services.vector_store import (
    store_chunks,
    collection
)


sample_chunks = [
    {
        "filename": "sample.pdf",
        "page_number": 1,
        "chunk_index": 0,
        "text": (
            "Machine learning allows computers "
            "to learn patterns from data."
        )
    },
    {
        "filename": "sample.pdf",
        "page_number": 2,
        "chunk_index": 1,
        "text": (
            "Deep learning uses neural networks "
            "to learn complex patterns."
        )
    }
]


# Generate embeddings
embeddings = []

for chunk in sample_chunks:

    vector = generate_embedding(
        chunk["text"]
    )

    embeddings.append(vector)



stored_ids = store_chunks(
    sample_chunks,
    embeddings
)


print("Documents stored successfully!")

print("Stored IDs:", stored_ids)

print("Total records:", collection.count())
