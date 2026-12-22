
from app.services.embedding_service import generate_embedding


sample_text = (
    "Artificial intelligence helps computers "
    "perform tasks that normally require human intelligence."
)

vector = generate_embedding(sample_text)

print("Embedding generated successfully!")

print("Vector dimensions:", len(vector))

print("First five values:", vector[:5])
