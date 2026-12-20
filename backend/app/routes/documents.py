from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from ..database import get_db
from ..middleware.auth_middleware import get_current_user
from ..models.user import User
from ..services import document_service as ds

router = APIRouter(prefix="/documents", tags=["Documents"])


def _out(d):
    return {
        "id": d.id, "filename": d.filename, "page_count": d.page_count,
        "chunk_count": d.chunk_count, "created_at": d.created_at,
    }


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    data = await file.read()
    doc = ds.ingest_pdf(db, current_user.id, file.filename or "document.pdf", data)
    return _out(doc)


@router.get("/")
def list_my_documents(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return [_out(d) for d in ds.list_documents(db, current_user.id)]


@router.delete("/{document_id}")
def delete_my_document(
    document_id: int,
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user),
):
    if not ds.delete_document(db, current_user.id, document_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return {"deleted": True}
