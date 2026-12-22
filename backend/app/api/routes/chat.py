
from fastapi import APIRouter, HTTPException

from app.schemas.chat import (
    AskQuestionRequest,
    AskQuestionResponse
)

from app.services.retrieval_service import search_similar_chunks
from app.services.generation_service import generate_answer
from app.services.query_service import rewrite_question

from app.services.conversation_service import (
    create_conversation,
    save_message,
    get_conversation_history,
    get_conversation_document_ids
)


router = APIRouter(
    prefix="/chat",
    tags=["Chat"]
)


@router.post("/ask", response_model=AskQuestionResponse)
def ask_question(request: AskQuestionRequest):

  
    if request.document_ids is not None:
        selected_ids = list(dict.fromkeys(request.document_ids))
    else:
        selected_ids = [request.document_id]

    selected_ids = sorted(selected_ids)

   
    if request.conversation_id:

        conversation_document_ids = get_conversation_document_ids(
            request.conversation_id
        )

        if conversation_document_ids is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found"
            )

        if sorted(conversation_document_ids) != selected_ids:
            raise HTTPException(
                status_code=400,
                detail="Selected documents do not match this conversation"
            )

        conversation_id = request.conversation_id

    else:
        try:
            conversation_id = create_conversation(selected_ids)
        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error)
            )

    history = get_conversation_history(
        conversation_id,
        limit=10
    )

    try:
        search_query = rewrite_question(
            request.question,
            history
        )

    except Exception as error:
        print(f"Query rewriting unavailable: {error}")

        previous_context = "\n".join(
            message["role"] + ": " + message["content"]
            for message in history[-4:]
        )

        search_query = f"""
Previous conversation:
{previous_context}

Current question:
{request.question}
"""

    
    try:
        retrieved_chunks = search_similar_chunks(
            query=search_query,
            document_ids=selected_ids,
            top_k=request.top_k
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Document retrieval failed: {error}"
        ) from error

    if not retrieved_chunks:
        raise HTTPException(
            status_code=404,
            detail="No indexed chunks found for the selected documents"
        )

   
    try:
        answer = generate_answer(
            question=request.question,
            retrieved_chunks=retrieved_chunks,
            conversation_history=history
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Answer generation failed: {error}"
        ) from error


    save_message(
        conversation_id,
        "user",
        request.question
    )

    save_message(
        conversation_id,
        "assistant",
        answer
    )


    sources = []

    for chunk in retrieved_chunks:

        metadata = chunk["metadata"]

        sources.append({
            "filename": metadata["filename"],
            "page_number": metadata["page_number"],
            "chunk_index": metadata["chunk_index"],
            "similarity": round(chunk["similarity"], 4)
        })

    return {
        "answer": answer,
        "document_id": selected_ids[0],
        "document_ids": selected_ids,
        "conversation_id": conversation_id,
        "sources": sources
    }
