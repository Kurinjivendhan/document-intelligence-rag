
def split_text_into_chunks(
    pages: list[dict],
    chunk_size: int = 1000,
    chunk_overlap: int = 150
) -> list[dict]:

    if chunk_size <= 0:
        raise ValueError("Chunk size must be positive")

    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError(
            "Overlap must be non-negative and smaller than chunk size"
        )

    chunks = []

    for page in pages:

        text = page["text"]

        start = 0
        chunk_index = 0

        while start < len(text):

            end = min(start + chunk_size, len(text))


            if end < len(text):

                boundary = text.rfind(
                    " ",
                    start + int(chunk_size * 0.7),
                    end
                )

                if boundary != -1:
                    end = boundary

            chunk_text = text[start:end].strip()

            if len(chunk_text) >= 50:

                chunks.append({
                    "filename": page["filename"],
                    "page_number": page["page_number"],
                    "chunk_index": chunk_index,
                    "text": chunk_text
                })

                chunk_index += 1

            if end == len(text):
                break


            next_start = max(start + 1, end - chunk_overlap)


            next_boundary = text.find(" ", next_start, end)

            if next_boundary != -1:
                next_start = next_boundary + 1

            start = next_start

    return chunks
