"""
DocuBot AI Service — FastAPI server for document ingestion and RAG queries.
Uses Ollama for local LLM inference and embeddings.
"""

import os
import json
import shutil
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv

from services.session_store import (
    create_session,
    get_all_sessions,
    get_session,
    delete_session,
    get_session_documents,
    UPLOADS_DIR,
)
from services.ingestion import ingest_document
from services.rag_chain import query_documents

load_dotenv()

app = FastAPI(title="DocuBot AI Service", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Session Endpoints ───────────────────────────────────────────────────────


@app.get("/api/sessions")
async def list_sessions():
    """List all chat sessions."""
    return {"sessions": get_all_sessions()}


class CreateSessionRequest(BaseModel):
    name: str = None


@app.post("/api/sessions")
async def create_new_session(req: CreateSessionRequest = None):
    """Create a new chat session."""
    name = req.name if req else None
    session = create_session(name)
    return {"session": session}


@app.delete("/api/sessions/{session_id}")
async def delete_existing_session(session_id: str):
    """Delete a session and all its data."""
    success = delete_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"success": True}


@app.get("/api/sessions/{session_id}/documents")
async def list_session_documents(session_id: str):
    """List all documents in a session."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"documents": get_session_documents(session_id)}


# ─── Document Upload ─────────────────────────────────────────────────────────


@app.post("/api/upload")
async def upload_document(
    file: UploadFile = File(...),
    session_id: str = Form(...),
):
    """Upload and ingest a PDF document into a session's vector store."""
    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    # Validate session exists
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Save uploaded file
    session_uploads = os.path.join(UPLOADS_DIR, session_id)
    os.makedirs(session_uploads, exist_ok=True)
    file_path = os.path.join(session_uploads, file.filename)

    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    try:
        # Ingest document
        doc_info = ingest_document(session_id, file_path, file.filename)
        return {"success": True, "document": doc_info}
    except Exception as e:
        # Clean up file on failure
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=str(e))


# ─── Chat / RAG Query ────────────────────────────────────────────────────────


class ChatRequest(BaseModel):
    session_id: str
    question: str
    chat_history: list = []


@app.post("/api/chat")
async def chat(req: ChatRequest):
    """Query documents with RAG and stream the response."""
    session = get_session(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    async def event_stream():
        async for chunk in query_documents(
            req.session_id, req.question, req.chat_history
        ):
            yield f"data: {json.dumps(chunk)}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# ─── Health Check ─────────────────────────────────────────────────────────────


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "docubot-ai"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
