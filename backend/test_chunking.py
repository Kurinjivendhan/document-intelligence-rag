
from app.services.text_splitter import split_text_into_chunks


sample_pages = [
    {
        "filename": "sample.pdf",
        "page_number": 1,
        "text": (
            "Artificial intelligence is transforming industries. " * 40
        )
    }
]

chunks = split_text_into_chunks(
    sample_pages,
    chunk_size=200,
    chunk_overlap=30
)

print("Total chunks:", len(chunks))

for chunk in chunks:

    print("\n-----------------------")

    print("Filename:", chunk["filename"])
    print("Page:", chunk["page_number"])
    print("Chunk:", chunk["chunk_index"])
    print("Characters:", len(chunk["text"]))
    print("Text:", chunk["text"])
