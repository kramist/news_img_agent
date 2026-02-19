"""
Phase 1: 意图识别与数据抽取 Agent。
从财经新闻/财报文本中抽取结构化 Infographic JSON，供前端白模渲染。
使用 Kimi 2.5（月之暗面 Moonshot）API，OpenAI 兼容接口，API Key 从环境变量 MOONSHOT_API_KEY 读取。
"""
import json
import os
import re

from openai import OpenAI

from app.schemas import InfographicSchema

MOONSHOT_BASE_URL = "https://api.moonshot.cn/v1"
DEFAULT_MODEL = "kimi-k2-turbo-preview"

SYSTEM_PROMPT = """你是一个财经内容结构化抽取助手。你的任务是将用户提供的财经新闻或财报文本，抽取为严格符合以下 JSON 结构的图文配置。

你必须只输出一个合法的 JSON 对象，不要用 markdown 代码块包裹，不要输出任何解释文字。

JSON 结构要求：
- title (string)：来自原文的主标题或最核心概括。
- subtitle (string，可选)：副标题。
- key_metrics (array，可选)：每项为 { "label": string, "value": string, "unit": string 可选 }，从原文抽取关键数字，不要编造。
- layout (string)：AntV Infographic 风格标识，如 "list-row-simple-horizontal-arrow"。
- blocks (array)：按阅读顺序排列的块，每项为以下三种之一：
  - 文本：{ "type": "text", "content": string, "style": { "fontSize": number 可选, "fontWeight": string 可选 } 可选 }
  - 图表：{ "type": "chart", "chartType": "bar"|"line"|"pie", "data": array 可选, "option": object 可选 }
  - 图片占位：{ "type": "image_placeholder", "width": number, "height": number, "x": number, "y": number, "theme_hint": string 可选 }，尺寸如横幅 800x200、头像 400x400。
"""


def extract_infographic(raw_text: str) -> InfographicSchema:
    """
    从原始文本抽取 Infographic 结构化数据。
    使用 Kimi（Moonshot）API，response_format 为 json_object，输出经 Pydantic 校验。
    """
    api_key = (os.environ.get("MOONSHOT_API_KEY") or "").strip().strip("\ufeff")
    if not api_key:
        raise ValueError("MOONSHOT_API_KEY 未配置，请在环境变量或 .env 中设置")

    client = OpenAI(api_key=api_key, base_url=MOONSHOT_BASE_URL)
    model = (os.environ.get("MOONSHOT_MODEL") or DEFAULT_MODEL).strip()

    try:
        response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": raw_text},
        ],
        response_format={"type": "json_object"},
    )
    except Exception as e:
        err_msg = str(e).lower()
        if "401" in err_msg or "invalid_authentication" in err_msg or "invalid authentication" in err_msg:
            raise ValueError(
                "Moonshot API 认证失败 (401)。请检查：1) MOONSHOT_API_KEY 是否在 backend/.env 中正确填写；"
                "2) Key 是否在 https://platform.moonshot.ai/console/api-keys 有效且未过期。"
            ) from e
        raise

    content = response.choices[0].message.content
    if not content:
        raise ValueError("LLM 返回为空")
    content = content.strip()
    if content.startswith("```"):
        content = re.sub(r"^```(?:json)?\s*", "", content)
        content = re.sub(r"\s*```\s*$", "", content)
    data = json.loads(content)
    return InfographicSchema.model_validate(data)
