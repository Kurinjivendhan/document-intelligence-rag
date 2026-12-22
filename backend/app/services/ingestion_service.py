
from app.services.pdf_loader import extract_text_from_pdf
from app.services.text_splitter import split_text_into_chunks
from app.services.embedding_service import generate_embedding
from app.services.vector_store import store_chunks

import uuid


def ingest_document(
    pdf_bytes: bytes,
    filename: str
) -> dict:

    extracted = extract_text_from_pdf(
        pdf_bytes,
        filename
    )

    pages = extracted["extracted_pages"]

    if not pages:
        raise ValueError("No extractable text found")

    
    chunks = split_text_into_chunks(
        pages,
        chunk_size=1000,
        chunk_overlap=150
    )

    if not chunks:
        raise ValueError("No usable text chunks generated")

  
    document_id = uuid.uuid4().hex

    for chunk in chunks:
        chunk["document_id"] = document_id

   
    embeddings = []

    for chunk in chunks:

        vector = generate_embedding(
            chunk["text"]
        )

        embeddings.append(vector)

  
    stored_ids = store_chunks(
        chunks,
        embeddings
    )

    return {
        "document_id": document_id,
        "filename": filename,
        "total_pages": extracted["total_pages"],
        "total_chunks": len(chunks),
        "stored_chunks": len(stored_ids)
    }
