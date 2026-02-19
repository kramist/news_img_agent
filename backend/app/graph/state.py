"""LangGraph 工作流状态（Phase 2 HITL）"""
from typing import TypedDict


class InfographicState(TypedDict, total=False):
    raw_text: str
    infographic_json: dict
    status: str  # "extracting" | "awaiting_confirmation" | "confirmed" | "done"

