# Phase 4: Puppeteer 无头截屏微服务

接收终态 Infographic JSON，用无头 Chromium 渲染与前端一致的画布，返回 2x 超清长图 PNG。

## 前置

1. 先构建前端：在项目根目录执行 `cd frontend && npm run build`，生成 `frontend/dist`（含 `export.html`）。
2. Node.js 18+。

## 安装与启动

```bash
cd export
npm install
npm start
```

默认端口 `3456`，可通过环境变量 `EXPORT_PORT` 修改。

## API

- **POST /export**  
  - Body: `{ "infographic_json": InfographicData, "canvas_preset_id"?: string }`  
  - 返回: `image/png` 流（直接下载为 PNG 长图）。  
  - 可选 `canvas_preset_id`，默认 `width-only-750`。

## DoD

发送含大量文字、ECharts 图与多张 AI 图的 payload，数秒内返回一张排版精准、无乱码、字体渲染完美的 2x 超清长图。
