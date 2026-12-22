import pymupdf

def extract_text_from_pdf(pdf_bytes: bytes, filename: str) -> dict:
    extracted_pages = []

    document = pymupdf.open(
        stream=pdf_bytes,
        filetype="pdf"
    )

    try:
        total_pages = document.page_count

        for page_number, page in enumerate(document, start=1):
            text = page.get_text("text")

            if text.strip():
                extracted_pages.append({
                    "filename": filename,
                    "page_number": page_number,
                    "text": text.strip()
                })

    finally:
        document.close()

    return {
        "filename": filename,
        "total_pages": total_pages,
        "extracted_pages": extracted_pages
    }