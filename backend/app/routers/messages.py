import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app import db
from app.dependencies import get_conn, get_store
from app.services.chat import answer_question, answer_question_stream

router = APIRouter(prefix="/chats/{chat_id}/messages", tags=["messages"])

class Ask(BaseModel):
    question: str = Field(min_length=1, max_length=2000)

@router.post("")
def ask(chat_id: int, body: Ask, conn=Depends(get_conn), store=Depends(get_store)):
    if not db.get_chat(conn, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")

    try:
        result = answer_question(conn, store, chat_id, body.question.strip())
    except Exception:
        raise HTTPException(status_code=503, detail="The AI service is busy. Please try again.")

    return {
        "question": result['question'],
        "answer": result["answer"],
        "sources": [
            {"filename": c["filename"], "page": c["page"], "text": c["text"], "score": c["score"], "rerank_score": c.get("rerank_score")}
            for c in result["sources"]
        ],
    }

@router.post("/stream")
def ask_stream(chat_id: int, body: Ask, conn=Depends(get_conn), store=Depends(get_store)):
    if not db.get_chat(conn, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")

    question = body.question.strip()

    def event_stream():
        stream_conn = db.get_connection() 
        try:
            for event in answer_question_stream(stream_conn, store, chat_id, question):
                yield f"data: {json.dumps(event)}\n\n"
        finally:
            stream_conn.close()

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )

@router.get("")
def list_messages(chat_id: int, conn=Depends(get_conn)):
    if not db.get_chat(conn, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")

    messages = db.get_messages(conn, chat_id)

    # 1. Read the saved chunk ids out of each message
    ids_by_message = {}
    all_ids = set()
    for m in messages:
        try:
            ids = json.loads(m["sources"]) if m["sources"] else []
        except ValueError:
            ids = []
        ids_by_message[m["id"]] = ids
        all_ids.update(ids)

    # 2. Look up all the chunks together, in batches to stay under SQLite's limit
    chunks = {}
    id_list = list(all_ids)
    for start in range(0, len(id_list), 500):
        chunks.update(db.get_chunks(conn, id_list[start:start + 500]))

    # 3. Replace the raw ids with the details the frontend shows
    for m in messages:
        m["sources"] = [
            {"filename": chunks[i]["filename"], "page": chunks[i]["page"], "text": chunks[i]["text"]}
            for i in ids_by_message[m["id"]]
            if i in chunks
        ]

    return messages