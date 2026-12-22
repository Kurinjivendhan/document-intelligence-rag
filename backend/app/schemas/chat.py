
from pydantic import BaseModel, Field, model_validator


class AskQuestionRequest(BaseModel):
    question: str = Field(min_length=1)

    document_id: str | None = None
    document_ids: list[str] | None = None

    conversation_id: str | None = None
    top_k: int = Field(default=3, ge=1, le=10)

    @model_validator(mode="after")
    def validate_documents(self):
        if not self.document_id and not self.document_ids:
            raise ValueError("At least one document ID is required")

        if self.document_ids is not None:
            if not self.document_ids:
                raise ValueError("Document IDs cannot be empty")

            if any(not doc_id.strip() for doc_id in self.document_ids):
                raise ValueError("Document IDs cannot be empty")

        return self


class SourceReference(BaseModel):
    filename: str
    page_number: int
    chunk_index: int
    similarity: float


class AskQuestionResponse(BaseModel):
    answer: str
    document_id: str
    document_ids: list[str] = Field(default_factory=list)
    conversation_id: str
    sources: list[SourceReference]