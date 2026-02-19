/**
 * Phase 4: 无头 Chromium 渲染终态 JSON + 截屏，返回 2x 超清长图。
 * 依赖：先在前端执行 npm run build，将 dist 置于 ../frontend/dist。
 */
import path from 'path'
import { fileURLToPath } from 'url'
import express from 'express'
import puppeteer from 'puppeteer'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(__dirname, '../frontend/dist')
const PORT = Number(process.env.EXPORT_PORT) || 3456

const app = express()
app.use(express.json({ limit: '2mb' }))
app.use(express.static(DIST))

let server = null
let browser = null

app.post('/export', async (req, res) => {
  const { infographic_json, canvas_preset_id } = req.body || {}
  if (!infographic_json || !infographic_json.title || !Array.isArray(infographic_json.blocks)) {
    return res.status(400).json({
      error: 'body 需包含 infographic_json（含 title 与 blocks）',
    })
  }

  if (!server) {
    return res.status(503).json({ error: '服务未就绪' })
  }

  const baseUrl = `http://127.0.0.1:${server.address().port}`
  let page = null
  try {
    if (!browser) {
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      })
    }
    page = await browser.newPage()
    await page.setViewport({ width: 800, height: 600, deviceScaleFactor: 1 })
    await page.evaluateOnNewDocument((data) => {
      window.__EXPORT_DATA__ = data
    }, { infographic_json, canvas_preset_id: canvas_preset_id || 'width-only-750' })
    await page.goto(`${baseUrl}/export.html`, {
      waitUntil: 'networkidle0',
      timeout: 15000,
    })
    await page.waitForFunction(
      () => window.__RENDER_DONE__ === true,
      { timeout: 15000 }
    )
    const buffer = await page.screenshot({
      type: 'png',
      fullPage: true,
      deviceScaleFactor: 2,
    })
    await page.close()
    res.setHeader('Content-Type', 'image/png')
    res.setHeader('Content-Disposition', 'attachment; filename="infographic.png"')
    res.send(buffer)
  } catch (err) {
    if (page) await page.close().catch(() => {})
    console.error('Export error:', err)
    res.status(500).json({
      error: err?.message || '截屏失败',
    })
  }
})

server = app.listen(PORT, () => {
  console.log(`Export service: http://127.0.0.1:${PORT} (static: ${DIST})`)
})

process.on('SIGINT', async () => {
  if (browser) await browser.close()
  process.exit(0)
})
