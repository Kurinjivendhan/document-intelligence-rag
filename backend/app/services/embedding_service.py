
from google import genai

from app.core.config import settings


client = genai.Client(
    api_key=settings.GEMINI_API_KEY
)

EMBEDDING_MODEL = "gemini-embedding-2"

EMBEDDING_DIMENSIONS = 768


def generate_embedding(text: str) -> list[float]:

    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text,
        config={
            "output_dimensionality": EMBEDDING_DIMENSIONS
        }
    )

    embedding = response.embeddings[0].values

    return embedding
