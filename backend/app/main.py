from pathlib import Path

from dotenv import load_dotenv

# 加载 backend 目录下的 .env（便于配置 MOONSHOT_API_KEY）
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import extract, export_api, workflow

app = FastAPI(
    title="财经制图 Agent API",
    description="Phase 1: 意图识别与数据抽取 → 白模 JSON",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(extract.router, prefix="/api/v1", tags=["extract"])
app.include_router(workflow.router, prefix="/api/v1", tags=["workflow"])
app.include_router(export_api.router, prefix="/api/v1", tags=["export"])


@app.get("/api/v1/health")
def health():
    return {"status": "ok"}
