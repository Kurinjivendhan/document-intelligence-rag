
from app.services.retrieval_service import search_similar_chunks

document_id = "aa28bb64dee4463495868fb2b68c89ff"

question = "What technical skills are mentioned in this resume?"

results = search_similar_chunks(
    query=question,
    document_id=document_id,
    top_k=3
)

print("\nQUESTION:")
print(question)

print("\nRETRIEVED CHUNKS:")

for index, chunk in enumerate(results, start=1):
    metadata = chunk["metadata"]

    print(f"\nResult {index}")
    print("Filename:", metadata["filename"])
    print("Page:", metadata["page_number"])
    print("Similarity:", round(chunk["similarity"], 4))
    print("Content:", chunk["text"])

if not results:
    print("No matching chunks found.")
