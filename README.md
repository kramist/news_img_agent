# 财经制图 Agent 平台

Monorepo：Phase 1 实现「文本 → 结构化 JSON → 前端白模画布」的确定性核心链路。

## 技术栈

- **后端:** Python 3.11+, FastAPI
- **前端:** React 18+, TypeScript, Vite, Fabric.js

## 快速开始

### 后端

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
# 抽取接口需配置 MOONSHOT_API_KEY（Kimi 2.5，环境变量或 .env）
# 必须在 backend 目录下执行（不要进入 app 子目录）
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API 文档: http://localhost:8000/docs  
- 健康检查: http://localhost:8000/api/v1/health  
- 抽取接口: `POST /api/v1/extract`，Body: `{ "raw_text": "财报或新闻文本" }`

### 前端

```bash
cd frontend
npm install
npm run dev
```

前端: http://localhost:5173

## 项目结构

```
news_img_agent/
├── backend/          # FastAPI
│   ├── app/
│   │   ├── agents/   # 意图识别与数据抽取
│   │   ├── api/      # 路由
│   │   ├── schemas/  # Pydantic / JSON Schema
│   │   └── main.py
│   └── requirements.txt
├── frontend/         # Vite + React + TypeScript
│   └── src/
│       ├── components/
│       └── types/
└── README.md
```

## Phase 1 DoD

- **后端：** 配置 `MOONSHOT_API_KEY` 后，输入财报/新闻文本，多次调用 `POST /api/v1/extract`，返回的 JSON 均符合 Schema，标题与关键指标与原文一致。
- **前端：** 在页面「直接粘贴 Infographic JSON」中粘贴返回的 `data`，点击「加载 JSON 并渲染」，画布应毫秒级渲染、排版准确、文本与占位符无重叠。
