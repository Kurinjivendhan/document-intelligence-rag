from app.services.document_registry import get_connection

with get_connection() as connection:

    documents = connection.execute(
        "SELECT * FROM documents"
    ).fetchall()

    for document in documents:
        print(dict(document))