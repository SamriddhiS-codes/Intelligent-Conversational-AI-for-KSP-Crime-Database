from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..controllers import query_controller
from ..middleware.auth_middleware import get_current_user
from ..models.user import User

router = APIRouter(prefix="/query", tags=["Query"])

class QueryRequest(BaseModel):
    question: str
    conversation_history: Optional[list[dict]] = []
    conversation_id: Optional[int] = None
    document_ids: Optional[list[int]] = None  # narrow document search to these files
    force_documents: Optional[bool] = False  # question is about a just-attached PDF

@router.post("/")
def run_query(
    body: QueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return query_controller.handle_query(
        db, body.question, body.conversation_history,
        user_id=current_user.id, conversation_id=body.conversation_id,
        document_ids=body.document_ids, force_documents=bool(body.force_documents),
    )