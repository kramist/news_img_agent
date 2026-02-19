"""
Phase 1 权威 Infographic 结构化输出 Schema。
与前端类型、AntV 排版语义对齐，供 LLM Structured Output 使用。
"""
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class KeyMetric(BaseModel):
    label: str
    value: str
    unit: Optional[str] = None


class TextBlockStyle(BaseModel):
    fontSize: Optional[int] = None
    fontWeight: Optional[str] = None


class TextBlock(BaseModel):
    type: Literal["text"] = "text"
    content: str
    style: Optional[TextBlockStyle] = None


class ChartBlock(BaseModel):
    type: Literal["chart"] = "chart"
    chartType: str = Field(..., description="e.g. bar, line, pie")
    data: Optional[list[Any]] = None
    option: Optional[dict[str, Any]] = None


class ImagePlaceholderBlock(BaseModel):
    type: Literal["image_placeholder"] = "image_placeholder"
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    x: int = Field(..., ge=0)
    y: int = Field(..., ge=0)
    theme_hint: Optional[str] = None


class InfographicSchema(BaseModel):
    """与前端画布、AntV 排版语义一致的单一权威 Schema。"""

    title: str
    subtitle: Optional[str] = None
    key_metrics: Optional[list[KeyMetric]] = None
    layout: str = Field(
        default="list-row-simple-horizontal-arrow",
        description="AntV Infographic 排版语法标识",
    )
    blocks: list[TextBlock | ChartBlock | ImagePlaceholderBlock] = Field(
        default_factory=list,
        description="块级元素：文本、图表、图片占位符",
    )


def get_openai_json_schema() -> dict:
    """返回 OpenAI Structured Output 可用的 JSON Schema（无 $defs 内联）。"""
    raw = InfographicSchema.model_json_schema()
    # OpenAI 要求 schema 中 definitions 以 $defs 形式存在，Pydantic 已生成
    return raw
