"""
Phase 2: LangGraph 人在回路 API — create / task / resume
"""
import uuid

from fastapi import APIRouter, HTTPException
from langgraph.types import Command

from app.graph import get_graph
from app.schemas.requests import CreateTaskRequest, ResumeRequest

router = APIRouter()


def _config(thread_id: str) -> dict:
    return {"configurable": {"thread_id": thread_id}}


@router.post("/create")
def create_task(req: CreateTaskRequest) -> dict:
    """创建制图任务：抽取白模 JSON 后在「白模就绪」节点中断，等待前端确认"""
    thread_id = str(uuid.uuid4())
    graph = get_graph()
    config = _config(thread_id)
    try:
        result = graph.invoke(
            {"raw_text": req.raw_text.strip()},
            config=config,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    interrupt_list = result.get("__interrupt__") or []
    if interrupt_list:
        value = getattr(interrupt_list[0], "value", interrupt_list[0])
        return {
            "task_id": thread_id,
            "status": "awaiting_confirmation",
            "data": value,
        }
    return {
        "task_id": thread_id,
        "status": "confirmed",
        "data": result.get("infographic_json"),
    }


@router.get("/task/{task_id}")
def get_task(task_id: str) -> dict:
    """查询任务当前状态与白模 JSON（中断时返回待确认的 data）"""
    graph = get_graph()
    config = _config(task_id)
    try:
        state = graph.get_state(config)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    if not state or not state.values:
        raise HTTPException(status_code=404, detail="任务不存在")
    values = state.values
    return {
        "task_id": task_id,
        "status": values.get("status", "unknown"),
        "data": values.get("infographic_json"),
    }


@router.post("/resume")
def resume_task(req: ResumeRequest) -> dict:
    """用户确认排版后提交修改后的 JSON，恢复工作流继续执行"""
    graph = get_graph()
    config = _config(req.task_id)
    try:
        result = graph.invoke(
            Command(resume=req.infographic_json),
            config=config,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return {
        "task_id": req.task_id,
        "status": result.get("status", "confirmed"),
        "data": result.get("infographic_json"),
    }
