"""
Phase 4: 转发到 Puppeteer 出图微服务，返回 PNG 流。
需配置环境变量 EXPORT_SERVICE_URL（如 http://127.0.0.1:3456），未配置时返回 503。
"""
import os

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.schemas.requests import ExportRequest

router = APIRouter()
EXPORT_SERVICE_URL = (os.environ.get("EXPORT_SERVICE_URL") or "").strip().rstrip("/")


@router.post("/export")
async def export_infographic(req: ExportRequest):
    """将终态 JSON 转发给出图服务，返回 PNG 图片。"""
    if not EXPORT_SERVICE_URL:
        raise HTTPException(
            status_code=503,
            detail="EXPORT_SERVICE_URL 未配置，请先启动 export 服务并设置环境变量",
        )
    payload = {
        "infographic_json": req.infographic_json,
        "canvas_preset_id": req.canvas_preset_id,
    }
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            r = await client.post(f"{EXPORT_SERVICE_URL}/export", json=payload)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"出图服务不可达: {e}")
    if r.status_code != 200:
        raise HTTPException(status_code=r.status_code, detail=r.text or "出图失败")
    return Response(
        content=r.content,
        media_type="image/png",
        headers={"Content-Disposition": "attachment; filename=infographic.png"},
    )