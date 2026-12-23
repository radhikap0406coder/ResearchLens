# ResearchLens — Chat with Paper (RAG)

This update adds a RAG-based question-answering feature to the existing ResearchLens stack.

## Architecture

- **Frontend:** Next.js / React / TypeScript
- **Backend:** Express + MongoDB
- **AI service:** FastAPI + LangChain + Gemini
- **PDF extraction:** PyMuPDF
- **Chunking:** RecursiveCharacterTextSplitter
- **Embeddings:** Gemini Embeddings (`models/gemini-embedding-001`)
- **Vector store:** FAISS (in-memory cache per paper)
- **Answer generation:** Gemini chat model

The backend loads the saved paper text from MongoDB and sends it to the AI service. The AI service creates/reuses a FAISS index, retrieves relevant chunks, and asks Gemini to answer using those chunks. Responses include chunk excerpts and page numbers when available.

## 1. Configure AI service

From `ai-service/`, create `.env` based on `.env.example`:

```env
MODEL=gemini-2.5-flash
GOOGLE_API_KEY=your_google_api_key_here
EMBEDDING_MODEL=models/gemini-embedding-001
```

Keep the real `.env` private. Do not commit it.

Install dependencies and run:

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The AI service should respond at `http://localhost:8000/`.

## 2. Configure backend

From `backend/`, create `.env` using `.env.example`:

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
AI_SERVICE_URL=http://localhost:8000
```

Install and run:

```bash
npm install
npm run dev
```

The backend should respond at `http://localhost:5000/`.

## 3. Configure frontend

From `frontend/`, create `.env.local` based on `.env.local.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Install and run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## 4. Test the feature

1. Start MongoDB (or make sure your MongoDB Atlas URI is reachable).
2. Start the AI service.
3. Start the Express backend.
4. Start the Next.js frontend.
5. Upload a text-based PDF from the home page.
6. Open the paper results and select the **Chat** tab.
7. Ask a question about the uploaded paper.

Suggested questions:
- What problem does this paper address?
- Explain the proposed methodology.
- Which dataset and evaluation metrics were used?
- What are the main results?
- What limitations are discussed?

## Notes and limitations

- Scanned/image-only PDFs are not OCR'd. They need selectable text; OCR can be added separately.
- Page labels are added during PDF extraction so retrieved excerpts can show page numbers.
- FAISS indexes are cached in the AI service process memory. They are rebuilt after an AI service restart and are not shared between multiple worker processes.
- The first chat request for a paper can take longer because the paper is chunked and embedded. Later requests reuse the cached index while the AI service stays running.
- Gemini API usage and rate limits apply to both embeddings and answer generation.
- The RAG assistant is instructed to say when the paper does not contain the answer, but generated answers should still be checked against the original paper.
