import { useState } from 'react'
import { WhiteboardCanvas } from './components/WhiteboardCanvas'
import type { InfographicData } from './types'
import { CANVAS_PRESETS, DEFAULT_PRESET_ID } from './constants/canvasPresets'

export default function App() {
  const [rawText, setRawText] = useState('')
  const [data, setData] = useState<InfographicData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [jsonInput, setJsonInput] = useState('')
  const [canvasPresetId, setCanvasPresetId] = useState(DEFAULT_PRESET_ID)
  const [taskId, setTaskId] = useState<string | null>(null)
  const [resumeJson, setResumeJson] = useState('')

  const handleExtract = async () => {
    if (!rawText.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/v1/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_text: rawText.trim() }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.detail ?? json.message ?? '请求失败')
      if (json.success && json.data) setData(json.data as InfographicData)
      else throw new Error('返回数据无效')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const handleLoadJson = () => {
    try {
      const parsed = JSON.parse(jsonInput) as { data?: InfographicData } | InfographicData
      const dataPayload = 'data' in parsed && parsed.data ? parsed.data : (parsed as InfographicData)
      if (dataPayload.title && Array.isArray(dataPayload.blocks)) {
        setData(dataPayload)
        setError(null)
      } else {
        setError('JSON 需包含 title 与 blocks（或为 /extract 的完整响应）')
      }
    } catch {
      setError('无效的 JSON')
    }
  }

  const handleCreateTask = async () => {
    if (!rawText.trim()) return
    setLoading(true)
    setError(null)
    setTaskId(null)
    try {
      const res = await fetch('/api/v1/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_text: rawText.trim() }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.detail ?? json.message ?? '请求失败')
      if (json.task_id && json.status === 'awaiting_confirmation' && json.data) {
        setTaskId(json.task_id)
        setData(json.data as InfographicData)
        setResumeJson(JSON.stringify(json.data, null, 2))
      } else {
        setData((json.data ?? null) as InfographicData | null)
        setTaskId(json.task_id ?? null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const handleResume = async () => {
    if (!taskId || !resumeJson.trim()) return
    setLoading(true)
    setError(null)
    try {
      let payload: InfographicData
      try {
        payload = JSON.parse(resumeJson) as InfographicData
      } catch {
        setError('确认排版的 JSON 无效')
        setLoading(false)
        return
      }
      if (!payload.title || !Array.isArray(payload.blocks)) {
        setError('JSON 需包含 title 与 blocks')
        setLoading(false)
        return
      }
      const res = await fetch('/api/v1/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: taskId, infographic_json: payload }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.detail ?? json.message ?? '请求失败')
      setData(json.data as InfographicData)
      setResumeJson(JSON.stringify(json.data, null, 2))
      setTaskId(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <h1>财经制图 Agent</h1>
      <p style={{ color: '#666' }}>Phase 1：输入财报/新闻文本，生成白模画布。</p>

      <section style={{ marginBottom: 24 }}>
        <label style={{ display: 'block', marginBottom: 8 }}>原文</label>
        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="粘贴财经新闻或财报片段..."
          rows={4}
          style={{ width: '100%', padding: 8, fontFamily: 'inherit' }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={handleExtract} disabled={loading} style={{ padding: '8px 16px' }}>
            {loading ? '抽取中…' : '抽取并渲染'}
          </button>
          <button type="button" onClick={handleCreateTask} disabled={loading} style={{ padding: '8px 16px' }}>
            {loading ? '创建中…' : '创建任务（人在回路）'}
          </button>
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <label style={{ display: 'block', marginBottom: 8 }}>或直接粘贴 Infographic JSON（DoD 测试）</label>
        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder='{"title":"...","blocks":[...]}'
          rows={3}
          style={{ width: '100%', padding: 8, fontFamily: 'monospace', fontSize: 12 }}
        />
        <button type="button" onClick={handleLoadJson} style={{ marginTop: 8, padding: '8px 16px' }}>
          加载 JSON 并渲染
        </button>
      </section>

      {error && <p style={{ color: '#c00', marginBottom: 16 }}>{error}</p>}

      {data && (
        <section>
          <h2>白模画布</h2>
          {taskId && (
            <div style={{ marginBottom: 12, padding: 12, background: '#f0f8ff', borderRadius: 8 }}>
              <p style={{ margin: '0 0 8px 0' }}>任务已暂停，可编辑下方 JSON 修改财报数字等，然后点击「确认排版」恢复工作流。</p>
              <textarea
                value={resumeJson}
                onChange={(e) => setResumeJson(e.target.value)}
                rows={8}
                style={{ width: '100%', padding: 8, fontFamily: 'monospace', fontSize: 12 }}
              />
              <button type="button" onClick={handleResume} disabled={loading} style={{ marginTop: 8, padding: '8px 16px' }}>
                {loading ? '提交中…' : '确认排版'}
              </button>
            </div>
          )}
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label style={{ fontWeight: 500 }}>画布尺寸：</label>
            <select
              value={canvasPresetId}
              onChange={(e) => setCanvasPresetId(e.target.value)}
              style={{ padding: '6px 10px', minWidth: 180 }}
            >
              {CANVAS_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.description ? `（${p.description}）` : ''}
                </option>
              ))}
            </select>
          </div>
          <WhiteboardCanvas data={data} canvasPresetId={canvasPresetId} />
        </section>
      )}
    </div>
  )
}
