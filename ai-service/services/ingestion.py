"""
Document Ingestion Pipeline
Loads PDFs, chunks them, generates embeddings via Ollama, and stores in FAISS.
"""

import os
import uuid
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_ollama import OllamaEmbeddings
from langchain_community.vectorstores import FAISS
from services.session_store import FAISS_DIR, add_document_to_session

# Shared embeddings instance
_embeddings = OllamaEmbeddings(model="nomic-embed-text")

_text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,
    length_function=len,
    separators=["\n\n", "\n", ". ", " ", ""],
)


def ingest_document(session_id: str, file_path: str, filename: str) -> dict:
    """
    Ingest a PDF document into the FAISS vector store for a given session.

    1. Load PDF pages
    2. Split into chunks
    3. Create or update FAISS index
    4. Save index to disk
    5. Record document in session store
    """
    # Load PDF
    loader = PyPDFLoader(file_path)
    pages = loader.load()

    if not pages:
        raise ValueError(f"No content could be extracted from {filename}")

    # Add metadata to each page
    doc_id = str(uuid.uuid4())
    for page in pages:
        page.metadata["doc_id"] = doc_id
        page.metadata["filename"] = filename
        page.metadata["session_id"] = session_id

    # Split into chunks
    chunks = _text_splitter.split_documents(pages)

    if not chunks:
        raise ValueError(f"No text chunks generated from {filename}")

    # FAISS index path for this session
    index_path = os.path.join(FAISS_DIR, session_id)

    # Create or update FAISS index
    if os.path.exists(index_path):
        # Load existing index and add new documents
        existing_store = FAISS.load_local(
            index_path, _embeddings, allow_dangerous_deserialization=True
        )
        new_store = FAISS.from_documents(chunks, _embeddings)
        existing_store.merge_from(new_store)
        existing_store.save_local(index_path)
    else:
        # Create new index
        os.makedirs(index_path, exist_ok=True)
        vector_store = FAISS.from_documents(chunks, _embeddings)
        vector_store.save_local(index_path)

    # Record document in session
    doc_info = {
        "id": doc_id,
        "filename": filename,
        "pages": len(pages),
        "chunks": len(chunks),
    }
    add_document_to_session(session_id, doc_info)

    return doc_info
