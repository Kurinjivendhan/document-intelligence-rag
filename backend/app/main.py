

from fastapi import FastAPI
from app.api.routes import documents, chat

from app.services.conversation_service import initialize_database

from app.services.document_registry import initialize_document_database

app = FastAPI(
    title="Document Intelligence RAG Assistant",
    description="An AI-powered document question answering system",
    version="1.0.0"
)

app.include_router(documents.router)
app.include_router(chat.router)


@app.get("/")
def home():
    return {
        "message": "Document Intelligence RAG Assistant API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "document-intelligence-rag"
    }


initialize_database()
initialize_document_database()