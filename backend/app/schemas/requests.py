from typing import Any

from pydantic import BaseModel


class ExtractRequest(BaseModel):
    raw_text: str


class CreateTaskRequest(BaseModel):
    raw_text: str


class ResumeRequest(BaseModel):
    task_id: str
    infographic_json: dict[str, Any]


class ExportRequest(BaseModel):
    infographic_json: dict[str, Any]
    canvas_preset_id: str | None = None
