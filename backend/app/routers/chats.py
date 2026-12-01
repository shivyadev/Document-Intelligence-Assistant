from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app import db
from app.dependencies import get_conn, get_store, owned_chat
from app.services.deletion import delete_chat
from app.auth import require_user

router = APIRouter(prefix="/chats", tags=["chats"])

class ChatCreate(BaseModel):
    title: str | None = None

@router.get("")
def list_chats(user_id=Depends(require_user), conn=Depends(get_conn)):
    return db.list_chats(conn, user_id)

@router.post("")
def create_chat(body: ChatCreate, user_id=Depends(require_user), conn=Depends(get_conn)):
    chat_id = db.create_chat(conn, body.title, user_id)
    return {"chat_id": chat_id, "title": body.title}

@router.delete("/{chat_id}")
def remove_chat(chat_id: int = Depends(owned_chat), conn=Depends(get_conn), store=Depends(get_store)):
    delete_chat(conn, store, chat_id)
    return {"deleted": chat_id}