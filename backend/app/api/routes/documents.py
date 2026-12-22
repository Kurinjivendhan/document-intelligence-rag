
from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.document_service import get_all_documents

from app.services.ingestion_service import ingest_document

from app.services.document_service import delete_document

from app.services.document_registry import register_document

from fastapi.responses import FileResponse

from app.services.document_service import get_document_file

from app.services.document_service import (
    get_all_documents,
    delete_document
)

from pathlib import Path
import uuid


router = APIRouter(
    prefix="/documents",
    tags=["Documents"]
)


MAX_FILE_SIZE = 10 * 1024 * 1024

BACKEND_DIR = Path(__file__).resolve().parents[3]

UPLOAD_DIR = BACKEND_DIR / "storage" / "uploads"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    try:

        content = await file.read(MAX_FILE_SIZE + 1)

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded PDF is empty"
            )

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="PDF exceeds 10 MB limit"
            )

        if not content.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file"
            )

        original_filename = file.filename.replace("\\", "/").split("/")[-1]

        saved_filename = f"{uuid.uuid4().hex}_{original_filename}"

        file_path = UPLOAD_DIR / saved_filename

        
        file_path.write_bytes(content)

      
        result = ingest_document(
            pdf_bytes=content,
            filename=original_filename
        )
        
        register_document(
        document_id=result["document_id"],
        filename=original_filename,
        stored_filename=saved_filename,
        file_path=str(file_path.resolve()),
        total_pages=result["total_pages"],
        total_chunks=result["total_chunks"]
)

        return {
            "message": "Document uploaded and indexed successfully",
            **result
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Document processing failed: {error}"
        ) from error

    finally:
        await file.close()


@router.get("/")
def list_documents():

    try:
        documents = get_all_documents()

        return {
            "total_documents": len(documents),
            "documents": documents
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve documents: {error}"
        )
        
        
@router.delete("/{document_id}")
def remove_document(document_id: str):

    try:
        result = delete_document(document_id)

        if not result["success"]:
            raise HTTPException(
                status_code=404,
                detail=result["message"]
            )

        return result

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Document deletion failed: {error}"
        ) from error


@router.get("/{document_id}/file")
def get_document_pdf(document_id: str):

    try:
        document = get_document_file(document_id)

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found"
            )

        return FileResponse(
            path=document["file_path"],
            media_type="application/pdf",
            filename=document["filename"],
            content_disposition_type="inline"
        )

    except HTTPException:
        raise

    except FileNotFoundError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error)
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not open PDF: {error}"
        ) from error