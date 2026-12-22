# Document Intelligence Assistant

An AI-powered document intelligence application built using Retrieval-Augmented Generation (RAG). Upload PDF documents, ask natural-language questions, retrieve relevant information, and receive context-grounded answers with source citations.

## Features

- PDF upload and text extraction
- Intelligent text chunking with overlap
- Semantic search using Gemini embeddings
- Persistent vector storage using ChromaDB
- Hybrid retrieval combining dense search and BM25
- AI-generated answers using Google Gemini
- Conversational question answering
- Multi-document question answering
- Source citations with PDF page navigation
- Document management and deletion
- Retrieval and answer-quality evaluation

## Technology Stack

**Frontend**
- React.js
- JavaScript
- HTML and CSS

**Backend**
- Python
- FastAPI
- REST APIs

**AI and Retrieval**
- Google Gemini API
- Gemini Embeddings
- ChromaDB
- BM25
- Retrieval-Augmented Generation (RAG)

**Database and Testing**
- SQLite
- Pytest

## Architecture

1. User uploads PDF documents through the frontend.
2. FastAPI extracts text from the PDF.
3. Text is divided into overlapping chunks.
4. Gemini generates embeddings for each chunk.
5. ChromaDB stores the vectors and document metadata.
6. User submits a natural-language question.
7. Hybrid retrieval finds relevant document chunks.
8. Gemini generates an answer grounded in retrieved context.
9. The application returns the answer with source citations.

## Project Structure

```text
document-intelligence-rag/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── storage/
│   ├── evaluation/
│   ├── tests/
│   └── requirements.txt
├── frontend/
├── .gitignore
└── README.md
```

## Evaluation

Initial evaluation results:

| Metric | Score |
|---|---:|
| Correctness | 4.67 / 5 |
| Faithfulness | 5.00 / 5 |
| Relevance | 5.00 / 5 |

- Answer evaluation dataset: 3 questions
- Automated text-splitter tests: 6 passed

These are initial evaluation results and should not be interpreted as production-level performance guarantees.

## Getting Started

### Backend

```bash
cd backend

python -m venv .venv

# Windows Git Bash
source .venv/Scripts/activate

pip install -r requirements.txt
```

Create a `.env` file and configure your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### Frontend

Install dependencies and start the React development server using the frontend package scripts:

```bash
cd frontend
npm install
npm run dev
```

## Testing

Run automated backend tests:

```bash
cd backend
python -m pytest tests/ -v
```

## Future Improvements

- Larger evaluation datasets
- Retrieval and answer latency benchmarking
- Authentication and user-level document isolation
- Cloud deployment
- Improved document format support

## Author

Developed as an AI engineering portfolio project to explore document processing, vector databases, hybrid retrieval, and LLM-powered applications.