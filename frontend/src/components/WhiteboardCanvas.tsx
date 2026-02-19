import { useEffect, useRef, useCallback, useState, useMemo } from 'react'
import { Canvas, Rect, FabricText, Textbox, FabricImage } from 'fabric'
import { initAligningGuidelines } from 'fabric/extensions'
import type { InfographicData } from '../types'
import { computeLayout, defaultMeasureText, type LayoutBlock } from '../utils/layout'
import { getPresetById } from '../constants/canvasPresets'
import { EChartBlock } from './EChartBlock'

const CANVAS_BG = '#fafafa'
const LUMINANCE_DARK = 150
const LUMINANCE_LIGHT = 180

function hasChartData(blk: LayoutBlock): boolean {
  if (blk.type !== 'chart') return false
  const data = blk.data as unknown[] | undefined
  const option = blk.option as Record<string, unknown> | undefined
  return (Array.isArray(data) && data.length > 0) || (option != null && Object.keys(option).length > 0)
}

/** Phase 3: 根据文本下方背景亮度调整文字颜色或加遮罩，保证可读性 */
function applyContrastToText(canvas: Canvas): void {
  const ctx = canvas.getContext()
  if (!ctx) return
  const objs = canvas.getObjects()
  for (const obj of objs) {
    if (!('text' in obj) || typeof (obj as { text?: string }).text !== 'string') continue
    const rect = obj.getBoundingRect()
    const x = Math.max(0, Math.floor(rect.left))
    const y = Math.max(0, Math.floor(rect.top))
    const w = Math.min(canvas.width! - x, Math.max(1, Math.ceil(rect.width)))
    const h = Math.min(canvas.height! - y, Math.max(1, Math.ceil(rect.height)))
    if (w <= 0 || h <= 0) continue
    let imageData: ImageData
    try {
      imageData = ctx.getImageData(x, y, w, h)
    } catch {
      continue
    }
    const d = imageData.data
    let sum = 0
    let n = 0
    for (let i = 0; i < d.length; i += 4) {
      sum += (d[i]! * 0.299 + d[i + 1]! * 0.587 + d[i + 2]! * 0.114)
      n += 1
    }
    const avg = n > 0 ? sum / n : 128
    if (avg < LUMINANCE_DARK) {
      obj.set('fill', '#ffffff')
    } else if (avg > LUMINANCE_LIGHT) {
      obj.set('fill', '#1a1a1a')
    }
  }
  canvas.requestRenderAll()
}

export interface WhiteboardCanvasProps {
  data: InfographicData | null
  /** 画布预设 id，如 'auto' | 'mobile-portrait' | 'mobile-long' */
  canvasPresetId?: string
  /** 导出模式：无 maxHeight，便于 Puppeteer 全页截图 */
  exportMode?: boolean
}

export function WhiteboardCanvas({ data, canvasPresetId = 'auto', exportMode = false }: WhiteboardCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fabricRef = useRef<Canvas | null>(null)
  const cleanupGuidelinesRef = useRef<(() => void) | null>(null)
  const [canvasReady, setCanvasReady] = useState(false)

  const measureText = useCallback(
    (text: string, fontSize: number, maxWidth: number) => defaultMeasureText(text, fontSize, maxWidth),
    []
  )

  const layout = useMemo(() => {
    if (!data) return null
    const preset = getPresetById(canvasPresetId)
    const canvasWidth = preset && preset.width > 0 ? preset.width : 0
    const canvasHeight = preset && preset.height > 0 ? preset.height : 0
    const layoutOptions =
      canvasWidth > 0 || canvasHeight > 0 ? { canvasWidth: canvasWidth || undefined, canvasHeight: canvasHeight || undefined } : undefined
    return computeLayout(data, measureText, layoutOptions)
  }, [data, canvasPresetId, measureText])

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return
    const el = canvasRef.current
    if (typeof Canvas === 'undefined') return
    try {
      const canvas = new Canvas(el, {
        selection: true,
        preserveObjectStacking: true,
        backgroundColor: CANVAS_BG,
      })
      fabricRef.current = canvas
      try {
        const cleanup = initAligningGuidelines(canvas)
        cleanupGuidelinesRef.current = cleanup
      } catch (_) {
        // 扩展加载失败时仅无辅助线，画布照常使用
      }
      setCanvasReady(true)
    } catch (_) {}
    return () => {
      cleanupGuidelinesRef.current?.()
      cleanupGuidelinesRef.current = null
      if (fabricRef.current) {
        fabricRef.current.dispose()
        fabricRef.current = null
      }
      setCanvasReady(false)
    }
  }, [])

  useEffect(() => {
    if (!layout || !canvasReady) return
    const canvas = fabricRef.current
    if (!canvas) return

    const { width, height, blocks, maxTextWidth: layoutMaxTextWidth } = layout
    canvas.setDimensions({ width, height })
    canvas.clear()
    canvas.backgroundColor = CANVAS_BG
    const safeTextWidth = Math.max(20, layoutMaxTextWidth ?? width - 48)
    for (const blk of blocks) {
      if (blk.type === 'text' && 'content' in blk && blk.content) {
        const textWidth = Math.min(Math.max(20, blk.width as number), safeTextWidth)
        const txt = new Textbox(blk.content as string, {
          left: blk.x,
          top: blk.y,
          width: textWidth,
          fontSize: (blk.fontSize as number) ?? 14,
          fontFamily: 'sans-serif',
          fontWeight: (blk.fontWeight as string) ?? 'normal',
          fill: '#333',
        })
        txt.set({ lockScalingX: true, lockScalingY: true })
        canvas.add(txt)
      } else if (blk.type === 'chart') {
        if (hasChartData(blk)) {
          const rect = new Rect({
            left: blk.x,
            top: blk.y,
            width: blk.width,
            height: blk.height,
            fill: 'transparent',
            selectable: false,
            evented: false,
          })
          canvas.add(rect)
        } else {
          const rect = new Rect({
            left: blk.x,
            top: blk.y,
            width: blk.width,
            height: blk.height,
            fill: '#e8e8e8',
            stroke: '#ccc',
            strokeWidth: 1,
          })
          canvas.add(rect)
          const label = new FabricText(`图表: ${(blk.chartType as string) ?? 'bar'}`, {
            left: blk.x + 8,
            top: blk.y + 8,
            fontSize: 12,
            fontFamily: 'sans-serif',
            fill: '#666',
          })
          label.set({ lockScalingX: true, lockScalingY: true })
          canvas.add(label)
        }
      } else if (blk.type === 'image_placeholder') {
        const imageUrl = blk.image_url as string | undefined
        if (imageUrl) {
          FabricImage.fromURL(imageUrl, { crossOrigin: 'anonymous' }, { left: blk.x, top: blk.y })
            .then((img) => {
              const scale = Math.min(blk.width / (img.width ?? 1), blk.height / (img.height ?? 1))
              img.scale(scale)
              img.set({ left: blk.x, top: blk.y, selectable: true })
              canvas.add(img)
              canvas.requestRenderAll()
              applyContrastToText(canvas)
            })
            .catch(() => {
              const rect = new Rect({
                left: blk.x,
                top: blk.y,
                width: blk.width,
                height: blk.height,
                fill: '#b0b0b0',
                stroke: '#888',
                strokeWidth: 1,
              })
              canvas.add(rect)
              canvas.requestRenderAll()
            })
        } else {
          const rect = new Rect({
            left: blk.x,
            top: blk.y,
            width: blk.width,
            height: blk.height,
            fill: '#b0b0b0',
            stroke: '#888',
            strokeWidth: 1,
          })
          canvas.add(rect)
          const label = new FabricText(`${blk.width}×${blk.height}`, {
            left: blk.x + blk.width / 2 - 20,
            top: blk.y + blk.height / 2 - 6,
            fontSize: 12,
            fontFamily: 'sans-serif',
            fill: '#fff',
          })
          label.set({ lockScalingX: true, lockScalingY: true })
          canvas.add(label)
        }
      }
    }
    canvas.requestRenderAll()
    if (!layout.blocks.some((b) => b.type === 'image_placeholder' && (b as LayoutBlock & { image_url?: string }).image_url)) {
      setTimeout(() => applyContrastToText(canvas), 100)
    }
  }, [layout, canvasReady])

  const chartBlocks = layout?.blocks.filter((blk) => blk.type === 'chart' && hasChartData(blk)) ?? []

  return (
    <div ref={containerRef} style={{ overflow: exportMode ? 'visible' : 'auto', maxHeight: exportMode ? 'none' : '80vh', position: 'relative' }}>
      <canvas ref={canvasRef} />
      {layout && chartBlocks.length > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: layout.width,
            height: layout.height,
            pointerEvents: 'none',
          }}
        >
          {chartBlocks.map((blk, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: blk.x,
                top: blk.y,
                width: blk.width,
                height: blk.height,
                pointerEvents: 'none',
              }}
            >
              <EChartBlock
                width={blk.width}
                height={blk.height}
                chartType={(blk.chartType as string) ?? 'bar'}
                data={blk.data as unknown[] | undefined}
                option={blk.option as Record<string, unknown> | undefined}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
