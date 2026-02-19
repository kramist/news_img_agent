from fastapi import APIRouter, HTTPException

from app.agents.extract_agent import extract_infographic
from app.schemas import InfographicSchema
from app.schemas.requests import ExtractRequest

router = APIRouter()


@router.post("/extract", response_model=None)
def extract(req: ExtractRequest) -> dict:
    """
    Phase 1: 意图识别与数据抽取。
    接收财经新闻/财报原文，返回符合 InfographicSchema 的 JSON，供前端白模渲染。
    """
    try:
        data: InfographicSchema = extract_infographic(req.raw_text)
        return {"success": True, "data": data.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
