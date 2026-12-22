# DocLens — Document Intelligence RAG Frontend

Modern React + Vite + Tailwind CSS v4 frontend built specifically for the existing FastAPI RAG backend in `../backend`.

## Features

- **Knowledge Base Sidebar**: Upload PDFs (max 10 MB), search/filter documents, view indexed page & chunk counts, select single or multiple documents for RAG queries, and delete with inline confirmation.
- **Drag & Drop Anywhere**: Drop a PDF anywhere on the window (or use the Upload modal) to index it immediately.
- **Multi-Document Grounded Chat**: Full Markdown rendering (`react-markdown` + `remark-gfm`) with copyable code blocks, auto-resizing composer, curated starter prompts, and multi-stage loading feedback.
- **Sources & Evidence Inspector**: Click any inline citation chip to open the right-hand Sources panel showing filename, page number, chunk index, cosine similarity score, and summary metrics.
- **Smart Session Management**: Persists conversation history in `localStorage` and automatically starts a new backend thread when you change the selected document set (matching FastAPI's conversation validation rule).
- **Retrieval Tuning**: Adjust `top_k` (1–10) directly from the top header.
- **Light / Dark Theme**: Sleek obsidian dark mode by default with a one-click light mode switch.
- **Zero-CORS Dev Proxy**: Vite proxies `/api/*` to `http://127.0.0.1:8000/*` during development, so no backend changes are required locally.

## Getting Started

1. Start the FastAPI backend (in a separate terminal):
   ```powershell
   cd ..\backend
   uvicorn app.main:app --reload
   ```

2. Install dependencies & run the frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173`.

## Environment Variables

Copy `.env.example` to `.env` if you want to customize backend URLs:

- `VITE_BACKEND_URL`: Dev proxy target for Vite (default: `http://127.0.0.1:8000`).
- `VITE_API_BASE_URL`: Explicit API base URL for production builds (if hosted separately from FastAPI, add `CORSMiddleware` to your FastAPI app).

## Backend Endpoints Used

- `GET /health`
- `GET /documents/`
- `POST /documents/upload`
- `DELETE /documents/{document_id}`
- `POST /chat/ask`
