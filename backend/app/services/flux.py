"""
Phase 3: 调用 Fal.ai Flux 按占位符尺寸与描述生成图片，返回 URL。
"""
import os
from typing import Any

import httpx

FAL_FLUX_URL = "https://fal.run/fal-ai/flux/schnell"
FAL_KEY_ENV = "FAL_KEY"


def generate_placeholder_image(width: int, height: int, theme_hint: str | None = None) -> str:
    """
    根据占位符宽高与风格描述生成图，返回图片 URL。
    使用 Fal.ai Flux Schnell；需环境变量 FAL_KEY。
    """
    key = (os.environ.get(FAL_KEY_ENV) or "").strip()
    if not key:
        raise ValueError("FAL_KEY 未配置")
    prompt = (theme_hint or "professional financial chart background, clean and minimal").strip()
    payload: dict[str, Any] = {
        "prompt": prompt[:1000],
        "image_size": {"width": min(1024, max(64, width)), "height": min(1024, max(64, height))},
        "num_inference_steps": 28,
        "num_images": 1,
    }
    resp = httpx.post(
        FAL_FLUX_URL,
        json=payload,
        headers={"Authorization": f"Key {key}", "Content-Type": "application/json"},
        timeout=60.0,
    )
    resp.raise_for_status()
    data = resp.json()
    images = data.get("images") or []
    if not images:
        raise ValueError("Fal 未返回图片")
    img = images[0]
    url = img.get("url") if isinstance(img, dict) else getattr(img, "url", None)
    if not url:
        raise ValueError("无法获取图片 URL")
    return url
