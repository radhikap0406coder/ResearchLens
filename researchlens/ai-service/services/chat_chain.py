import os
from typing import List, Literal

from dotenv import load_dotenv
from pydantic import BaseModel, Field
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate

from services.rag.retriever import get_retriever

load_dotenv()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=6000)


class ChatRequest(BaseModel):
    paper_id: str = Field(min_length=1, max_length=100)
    text: str = Field(min_length=50, max_length=500_000)
    question: str = Field(min_length=1, max_length=4000)
    history: List[ChatMessage] = Field(default_factory=list)


class SourceItem(BaseModel):
    chunk: int
    page: int | None = None
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceItem]


llm = ChatGoogleGenerativeAI(
    model=os.getenv("MODEL"),
    google_api_key=os.getenv("GOOGLE_API_KEY"),
    temperature=0.2,
)

rewrite_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        "Rewrite the latest user question as a standalone search query for a research paper. "
        "Use the conversation only to resolve references such as 'it' or 'that method'. "
        "Return only the standalone query. Do not answer it.",
    ),
    ("human", "Conversation so far:\n{history}\n\nLatest question: {question}"),
])

answer_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are ResearchLens, an academic research-paper assistant.
Answer the user's question using ONLY the retrieved paper excerpts below.
Use the conversation history to understand follow-up questions, but do not treat it as evidence.
If the paper does not contain the answer, clearly say that the information is not stated in the provided paper.
Do not invent datasets, metrics, authors, methods, results, or citations.
Explain technical ideas clearly and accurately.
When making claims from an excerpt, cite it using [Page N, Chunk M] when a page is shown,
or [Chunk M] when no page number is available.
Do not cite a chunk that does not support the claim.

Retrieved paper excerpts:
{context}""",
    ),
    ("human", "Conversation history:\n{history}\n\nQuestion: {question}"),
])


def _format_history(history: List[ChatMessage]) -> str:
    recent = history[-8:]
    if not recent:
        return "No previous conversation."
    return "\n".join(f"{item.role.upper()}: {item.content}" for item in recent)


async def chat_with_paper(request: ChatRequest) -> ChatResponse:
    history_text = _format_history(request.history)

    # Rewrite follow-up questions into a standalone retrieval query.
    rewrite_chain = rewrite_prompt | llm
    rewritten = await rewrite_chain.ainvoke({
        "history": history_text,
        "question": request.question.strip(),
    })
    search_query = rewritten.content
    if not isinstance(search_query, str):
        search_query = str(search_query)

    retriever = get_retriever(request.paper_id, request.text)
    documents = await retriever.ainvoke(search_query)

    if not documents:
        return ChatResponse(
            answer="I couldn't find relevant information about that question in the uploaded paper.",
            sources=[],
        )

    context_parts = []
    sources = []
    seen_chunks = set()

    for doc in documents:
        chunk_number = int(doc.metadata.get("chunk", 0))
        page_number = doc.metadata.get("page")
        source_label = (
            f"Page {page_number}, Chunk {chunk_number}"
            if page_number is not None else f"Chunk {chunk_number}"
        )
        context_parts.append(f"[{source_label}]\n{doc.page_content}")
        if chunk_number not in seen_chunks:
            sources.append(SourceItem(
                chunk=chunk_number,
                page=page_number,
                excerpt=doc.page_content[:450].strip(),
            ))
            seen_chunks.add(chunk_number)

    context = "\n\n---\n\n".join(context_parts)
    answer_chain = answer_prompt | llm
    response = await answer_chain.ainvoke({
        "context": context,
        "history": history_text,
        "question": request.question.strip(),
    })

    answer = response.content
    if not isinstance(answer, str):
        answer = str(answer)

    return ChatResponse(answer=answer, sources=sources)
