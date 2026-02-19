"""
Phase 2 + Phase 3: 抽取 -> 白模就绪(interrupt) -> resume -> 生图 -> 结束
"""
import copy
import os

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app.agents.extract_agent import extract_infographic
from app.graph.state import InfographicState
from app.services.flux import generate_placeholder_image


def extract_node(state: InfographicState) -> dict:
    raw = (state.get("raw_text") or "").strip()
    if not raw:
        return {"status": "error", "infographic_json": {}}
    schema = extract_infographic(raw)
    return {
        "infographic_json": schema.model_dump(),
        "status": "awaiting_confirmation",
    }


def whiteboard_ready_node(state: InfographicState) -> dict:
    """人在回路：暂停并暴露当前 JSON；resume 时用用户修改后的 JSON 更新状态"""
    current = state.get("infographic_json") or {}
    user_json = interrupt(current)
    if not isinstance(user_json, dict):
        user_json = current
    return {
        "infographic_json": user_json,
        "status": "confirmed",
    }


def generate_images_node(state: InfographicState) -> dict:
    """Phase 3: 为所有 image_placeholder 调用 Flux 生图并写入 image_url"""
    data = copy.deepcopy(state.get("infographic_json") or {})
    blocks = data.get("blocks") or []
    if not os.environ.get("FAL_KEY"):
        return {"infographic_json": data, "status": "done"}
    for i, blk in enumerate(blocks):
        if isinstance(blk, dict) and blk.get("type") == "image_placeholder":
            w = blk.get("width") or 400
            h = blk.get("height") or 300
            hint = blk.get("theme_hint")
            try:
                url = generate_placeholder_image(w, h, hint)
                blocks[i] = {**blk, "image_url": url}
            except Exception:
                pass
    data["blocks"] = blocks
    return {"infographic_json": data, "status": "done"}


def build_graph():
    builder = StateGraph(InfographicState)
    builder.add_node("extract", extract_node)
    builder.add_node("whiteboard_ready", whiteboard_ready_node)
    builder.add_node("generate_images", generate_images_node)
    builder.add_edge(START, "extract")
    builder.add_edge("extract", "whiteboard_ready")
    builder.add_edge("whiteboard_ready", "generate_images")
    builder.add_edge("generate_images", END)
    return builder


_memory = MemorySaver()


def get_graph():
    builder = build_graph()
    return builder.compile(checkpointer=_memory)
