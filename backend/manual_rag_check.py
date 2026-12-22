
from app.services.retrieval_service import search_similar_chunks

from app.services.generation_service import generate_answer


question = "How do computers learn patterns from data?"



retrieved_chunks = search_similar_chunks(
    query=question,
    document_ids=["8c9462d469314a2bb389a576e98afd7c"],
    top_k=3
)



answer = generate_answer(
    question=question,
    retrieved_chunks=retrieved_chunks
)


print("\nUSER QUESTION:")
print(question)

print("\nAI GENERATED ANSWER:")
print(answer)


print("\nSOURCES:")

for chunk in retrieved_chunks:

    metadata = chunk["metadata"]

    print(
        f"File: {metadata['filename']} | "
        f"Page: {metadata['page_number']}"
    )
