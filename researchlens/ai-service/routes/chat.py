from fastapi import APIRouter, HTTPException

from services.chat_chain import ChatRequest, ChatResponse, chat_with_paper

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        return await chat_with_paper(request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        print(f"[chat] AI service error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Chat service failed. Please try again.",
        )
