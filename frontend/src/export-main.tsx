/**
 * Phase 4 无头出图：仅渲染画布，数据由 Puppeteer 通过 window.__EXPORT_DATA__ 注入。
 * 渲染完成后设置 window.__RENDER_DONE__ = true。
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { WhiteboardCanvas } from './components/WhiteboardCanvas'
import type { InfographicData } from './types'
import { DEFAULT_PRESET_ID } from './constants/canvasPresets'
import './index.css'

declare global {
  interface Window {
    __EXPORT_DATA__?: { infographic_json: InfographicData; canvas_preset_id?: string }
    __RENDER_DONE__?: boolean
  }
}

const payload = window.__EXPORT_DATA__
const data: InfographicData | null = payload?.infographic_json ?? null
const canvasPresetId = payload?.canvas_preset_id ?? DEFAULT_PRESET_ID

function ExportApp() {
  const [done, setDone] = React.useState(false)
  React.useEffect(() => {
    const t = setTimeout(() => {
      window.__RENDER_DONE__ = true
      setDone(true)
    }, 800)
    return () => clearTimeout(t)
  }, [])
  if (!data) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        缺少 __EXPORT_DATA__.infographic_json
      </div>
    )
  }
  return (
    <div style={{ display: 'inline-block', minWidth: 1, minHeight: 1 }}>
      <WhiteboardCanvas data={data} canvasPresetId={canvasPresetId} exportMode />
      {!done && <div style={{ position: 'absolute', left: -9999 }} aria-hidden />}
    </div>
  )
}

const root = document.getElementById('root')
if (root) {
  ReactDOM.createRoot(root).render(<ExportApp />)
}
