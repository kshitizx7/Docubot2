"""
Session Store — In-memory session management with filesystem persistence.
Tracks sessions, their documents, and associated FAISS index paths.
"""

import os
import json
import shutil
import uuid
from datetime import datetime

SESSIONS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "sessions")
FAISS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "faiss_indices")
UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "uploads")

# In-memory store
_sessions: dict = {}


def _ensure_dirs():
    """Create necessary data directories if they don't exist."""
    os.makedirs(SESSIONS_DIR, exist_ok=True)
    os.makedirs(FAISS_DIR, exist_ok=True)
    os.makedirs(UPLOADS_DIR, exist_ok=True)


def _save_session(session_id: str):
    """Persist a single session to disk as JSON."""
    _ensure_dirs()
    filepath = os.path.join(SESSIONS_DIR, f"{session_id}.json")
    with open(filepath, "w") as f:
        json.dump(_sessions[session_id], f, indent=2, default=str)


def _load_sessions():
    """Load all sessions from disk into memory on startup."""
    _ensure_dirs()
    global _sessions
    for filename in os.listdir(SESSIONS_DIR):
        if filename.endswith(".json"):
            filepath = os.path.join(SESSIONS_DIR, filename)
            with open(filepath, "r") as f:
                session = json.load(f)
                _sessions[session["id"]] = session


def create_session(name: str = None) -> dict:
    """Create a new chat session."""
    _ensure_dirs()
    session_id = str(uuid.uuid4())
    session = {
        "id": session_id,
        "name": name or f"Session {len(_sessions) + 1}",
        "created_at": datetime.now().isoformat(),
        "documents": [],
    }
    _sessions[session_id] = session
    _save_session(session_id)
    return session


def get_all_sessions() -> list:
    """Return all sessions sorted by creation date (newest first)."""
    return sorted(_sessions.values(), key=lambda s: s["created_at"], reverse=True)


def get_session(session_id: str) -> dict | None:
    """Return a single session by ID."""
    return _sessions.get(session_id)


def delete_session(session_id: str) -> bool:
    """Delete a session and all its associated data (documents, FAISS index)."""
    if session_id not in _sessions:
        return False

    # Remove FAISS index directory
    faiss_path = os.path.join(FAISS_DIR, session_id)
    if os.path.exists(faiss_path):
        shutil.rmtree(faiss_path)

    # Remove uploaded files for this session
    uploads_path = os.path.join(UPLOADS_DIR, session_id)
    if os.path.exists(uploads_path):
        shutil.rmtree(uploads_path)

    # Remove session JSON
    session_file = os.path.join(SESSIONS_DIR, f"{session_id}.json")
    if os.path.exists(session_file):
        os.remove(session_file)

    del _sessions[session_id]
    return True


def add_document_to_session(session_id: str, doc_info: dict):
    """Record a document as belonging to a session."""
    if session_id in _sessions:
        _sessions[session_id]["documents"].append(doc_info)
        _save_session(session_id)


def remove_document_from_session(session_id: str, doc_id: str) -> bool:
    """Remove a document record from a session."""
    if session_id not in _sessions:
        return False
    docs = _sessions[session_id]["documents"]
    _sessions[session_id]["documents"] = [d for d in docs if d["id"] != doc_id]
    _save_session(session_id)
    return True


def get_session_documents(session_id: str) -> list:
    """Return all documents for a session."""
    session = _sessions.get(session_id)
    return session["documents"] if session else []


# Load existing sessions on module import
_load_sessions()
