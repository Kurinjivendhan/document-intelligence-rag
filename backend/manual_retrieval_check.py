
from app.services.retrieval_service import search_similar_chunks


question = "How do computers learn patterns from data?"

results = search_similar_chunks(
    query=question,
    document_ids=["8c9462d469314a2bb389a576e98afd7c"],
    top_k=3
)

print("\nUser question:", question)

print("\nRetrieved results:")

for index, result in enumerate(results, start=1):

    print("\n============================")

    print("Result:", index)

    print("Similarity:", round(result["similarity"], 4))

    print("Filename:", result["metadata"]["filename"])

    print("Page:", result["metadata"]["page_number"])

    print("Chunk:", result["metadata"]["chunk_index"])

    print("Text:", result["text"])
