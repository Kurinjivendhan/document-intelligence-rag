from app.services.pdf_loader import extract_text_from_pdf

file_path = "sample.pdf"

with open(file_path, "rb") as file:
    pdf_bytes = file.read()

pages = extract_text_from_pdf(pdf_bytes, "sample.pdf")

print("Total extracted pages:", len(pages))

for page in pages:
    print("\nPage:", page["page_number"])
    print("Text:", page["text"][:300])