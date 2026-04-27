"""
RAG Query Engine
Retrieves relevant context from FAISS and generates grounded responses via Ollama.
"""

import os
import asyncio
from langchain_ollama import OllamaEmbeddings, ChatOllama
from langchain_community.vectorstores import FAISS
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage
from services.session_store import FAISS_DIR

# Shared embeddings instance (same model as ingestion)
_embeddings = OllamaEmbeddings(model="nomic-embed-text")

# LLM for generating answers
_llm = ChatOllama(
    model="llama3",
    temperature=0.1,
    streaming=True,
)

# System prompt that enforces grounding
_SYSTEM_PROMPT = """You are DocuBot, an intelligent document assistant. Your job is to answer questions based ONLY on the provided document context.

RULES:
1. Answer ONLY based on the provided context below. Do NOT use any external knowledge.
2. If the answer is not found in the context, respond with: "I don't have enough information in the uploaded documents to answer this question."
3. When referencing information, mention which document and page it comes from when possible.
4. Be concise, accurate, and helpful.
5. Use markdown formatting for readability (bullet points, bold, headers, etc.).
6. If the question is ambiguous, ask for clarification while noting what you found in the documents.

CONTEXT FROM UPLOADED DOCUMENTS:
{context}
"""

_prompt = ChatPromptTemplate.from_messages([
    ("system", _SYSTEM_PROMPT),
    MessagesPlaceholder(variable_name="chat_history"),
    ("human", "{question}"),
])


def _format_docs(docs) -> str:
    """Format retrieved documents into a context string."""
    formatted = []
    for i, doc in enumerate(docs):
        source = doc.metadata.get("filename", "Unknown")
        page = doc.metadata.get("page", "?")
        formatted.append(
            f"[Source: {source}, Page {int(page) + 1}]\n{doc.page_content}"
        )
    return "\n\n---\n\n".join(formatted)


def _format_history(history: list) -> list:
    """Convert chat history dicts to LangChain message objects."""
    messages = []
    for msg in history:
        if msg["role"] == "user":
            messages.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            messages.append(AIMessage(content=msg["content"]))
    return messages


async def query_documents(session_id: str, question: str, chat_history: list = None):
    """
    Query the FAISS index for a session and stream a grounded response.

    Yields dicts with:
      - {"type": "token", "content": "..."} for each streamed token
      - {"type": "sources", "content": [...]} at the end with source info
      - {"type": "error", "content": "..."} on errors
    """
    index_path = os.path.join(FAISS_DIR, session_id)

    if not os.path.exists(index_path):
        yield {"type": "error", "content": "No documents have been uploaded to this session yet."}
        return

    try:
        # Load FAISS index
        vector_store = FAISS.load_local(
            index_path, _embeddings, allow_dangerous_deserialization=True
        )

        # Retrieve relevant chunks
        retriever = vector_store.as_retriever(search_kwargs={"k": 4})
        relevant_docs = retriever.invoke(question)

        if not relevant_docs:
            yield {"type": "token", "content": "I couldn't find any relevant information in the uploaded documents for your question."}
            yield {"type": "done", "content": ""}
            return

        # Format context and history
        context = _format_docs(relevant_docs)
        history = _format_history(chat_history or [])

        # Build the prompt chain
        chain = _prompt | _llm

        # Stream the response
        async for chunk in chain.astream({
            "context": context,
            "question": question,
            "chat_history": history,
        }):
            if hasattr(chunk, "content") and chunk.content:
                yield {"type": "token", "content": chunk.content}

        # Send source information
        sources = []
        seen = set()
        for doc in relevant_docs:
            key = f"{doc.metadata.get('filename', '')}_{doc.metadata.get('page', '')}"
            if key not in seen:
                seen.add(key)
                sources.append({
                    "filename": doc.metadata.get("filename", "Unknown"),
                    "page": int(doc.metadata.get("page", 0)) + 1,
                    "snippet": doc.page_content[:150] + "...",
                })

        yield {"type": "sources", "content": sources}
        yield {"type": "done", "content": ""}

    except Exception as e:
        yield {"type": "error", "content": f"Error processing query: {str(e)}"}
