# DocuBot2 — AI Document Chatbot

A RAG-based intelligent document chatbot that lets you upload PDFs and query them in natural language. **Runs fully locally** using Ollama — no API keys or cloud services required.

## Architecture

| Service | Port | Tech |
|---------|------|------|
| Frontend | 5173 | React + Vite + Tailwind CSS |
| Backend | 5000 | Node.js + Express |
| AI Service | 8000 | Python + FastAPI + LangChain + FAISS + Ollama |

## Prerequisites

- **Node.js** 18+
- **Python** 3.10+
- **Ollama** — [Install from ollama.com](https://ollama.com)

## Setup

### 1. Pull Ollama Models

```bash
ollama pull llama3
ollama pull nomic-embed-text
```

### 2. Install Dependencies

```bash
# Frontend
cd client
npm install

# Backend
cd ../server
npm install

# AI Service
cd ../ai-service
pip install -r requirements.txt
```

### 3. Start All Services

Open three terminals:

```bash
# Terminal 1: AI Service
cd ai-service
python main.py

# Terminal 2: Backend
cd server
npm run dev

# Terminal 3: Frontend
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

## Features

- 📄 **PDF Upload** — Drag-and-drop with progress tracking
- 💬 **Natural Language Chat** — Ask questions about your documents
- 🔍 **RAG Pipeline** — LangChain + FAISS for semantic similarity search
- 📡 **Streaming Responses** — Real-time token-by-token display
- 📚 **Multi-Document Sessions** — Organize documents into sessions
- 🎯 **Grounded Answers** — Responses strictly based on uploaded content
- 🏠 **Fully Local** — Powered by Ollama, no data leaves your machine
