from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.summarize import router as summarize_router
from routes.extract import router as extract_router
from routes.score import router as score_router
from routes.chat import router as chat_router

app = FastAPI(title="ResearchLens AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(summarize_router)
app.include_router(extract_router)
app.include_router(score_router)
app.include_router(chat_router)


@app.get("/")
def home():
    return {"message": "ResearchLens AI Service Running"}
