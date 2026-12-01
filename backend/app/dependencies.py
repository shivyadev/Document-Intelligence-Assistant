from fastapi import Request, Depends, HTTPException
from app import db
from app.auth import require_user

def get_conn():
    conn = db.get_connection()
    try:
        yield conn
    finally:
        conn.close()

def get_store(request: Request):
    return request.app.state.store

def owned_chat(chat_id: int, user_id: str = Depends(require_user), conn=Depends(get_conn)) -> int:
    if not db.get_owned_chat(conn, chat_id, user_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat_id