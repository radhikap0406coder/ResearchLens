import hashlib
import os
import re
from collections import OrderedDict
from typing import List

from dotenv import load_dotenv
from langchain_core.documents import Document
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS

load_dotenv()

# One process-local cache. The index is rebuilt automatically after a service restart.
_MAX_CACHED_PAPERS = 20
_VECTOR_CACHE = OrderedDict()


def _get_embeddings():
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("GOOGLE_API_KEY is missing from ai-service/.env")

    return GoogleGenerativeAIEmbeddings(
        model=os.getenv("EMBEDDING_MODEL", "models/gemini-embedding-001"),
        google_api_key=api_key,
    )


def get_retriever(paper_id: str, paper_text: str):
    """Build or reuse a FAISS index for one uploaded paper."""
    text_hash = hashlib.sha256(paper_text.encode("utf-8")).hexdigest()
    cached = _VECTOR_CACHE.get(paper_id)

    if cached and cached["text_hash"] == text_hash:
        _VECTOR_CACHE.move_to_end(paper_id)
        return cached["vector_store"].as_retriever(
            search_type="similarity",
            search_kwargs={"k": 4},
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1200,
        chunk_overlap=200,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    # The PDF extractor adds [Page N] markers. Split each page separately
    # so retrieved excerpts can be traced back to their original page.
    page_matches = re.split(r"\[Page (\d+)\]\s*", paper_text)
    page_sections = []
    if len(page_matches) > 1:
        for index in range(1, len(page_matches), 2):
            page_number = int(page_matches[index])
            page_content = page_matches[index + 1].strip() if index + 1 < len(page_matches) else ""
            if page_content:
                page_sections.append((page_number, page_content))
    else:
        page_sections.append((None, paper_text))

    documents: List[Document] = []
    chunk_number = 0
    for page_number, page_content in page_sections:
        for chunk in splitter.split_text(page_content):
            chunk_number += 1
            documents.append(Document(
                page_content=chunk,
                metadata={
                    "paper_id": paper_id,
                    "chunk": chunk_number,
                    "page": page_number,
                },
            ))

    if not documents:
        raise ValueError("No readable text was found in this paper.")

    vector_store = FAISS.from_documents(documents, _get_embeddings())
    _VECTOR_CACHE[paper_id] = {
        "text_hash": text_hash,
        "vector_store": vector_store,
    }
    _VECTOR_CACHE.move_to_end(paper_id)

    while len(_VECTOR_CACHE) > _MAX_CACHED_PAPERS:
        _VECTOR_CACHE.popitem(last=False)

    return vector_store.as_retriever(
        search_type="similarity",
        search_kwargs={"k": 4},
    )
