from app.services.vector_store import collection

document_ids = [
    "bf0ca0f413d942cfbe95ce4aa41761b5",
    "d62776820dcf48f2b314330fc6ad51bd",
]

for document_id in document_ids:
    print("\nDOCUMENT:", document_id)

    records = collection.get(
        where={"document_id": document_id},
        include=["documents", "metadatas"]
    )

    for document, metadata in zip(
        records["documents"],
        records["metadatas"]
    ):
        print("\nCHUNK:", metadata.get("chunk_index"))
        print(document[:500])
        