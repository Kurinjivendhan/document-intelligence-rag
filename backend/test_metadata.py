from app.services.vector_store import collection

results = collection.get(
    include=["metadatas"]
)

print("TOTAL RECORDS:", len(results["ids"]))

for index, metadata in enumerate(results["metadatas"]):
    print(f"\nRecord {index + 1}")
    print(metadata)