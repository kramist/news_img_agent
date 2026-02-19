/**
 * 根据 layout 与 blocks 计算各块的位置，避免重叠。
 * Phase 1：简单垂直堆叠，占位符使用 JSON 的 width/height。
 */
const PADDING = 24
const BLOCK_GAP = 16
const TITLE_FONT_SIZE = 24
const SUBTITLE_FONT_SIZE = 16
const BODY_FONT_SIZE = 14
const LINE_HEIGHT = 1.4
const DEFAULT_MAX_TEXT_WIDTH = 600

/** 根据画布预设宽度计算内容区最大宽度（0 表示自适应用默认值） */
export function getMaxTextWidth(canvasWidth: number): number {
  if (canvasWidth <= 0) return DEFAULT_MAX_TEXT_WIDTH
  return Math.max(200, canvasWidth - PADDING * 2)
}

export interface LayoutBlock {
  type: 'text' | 'chart' | 'image_placeholder'
  x: number
  y: number
  width: number
  height: number
  [key: string]: unknown
}

export interface LayoutResult {
  width: number
  height: number
  blocks: LayoutBlock[]
  maxTextWidth: number
}

/** 简单近似：不依赖 canvas 的文本宽高估算（用于服务端或首帧） */
export function defaultMeasureText(
  text: string,
  fontSize: number,
  maxWidth: number
): { width: number; height: number } {
  const approxCharWidth = fontSize * 0.6
  const lineHeight = fontSize * LINE_HEIGHT
  const width = Math.min(maxWidth, Math.ceil(text.length * approxCharWidth))
  const lines = Math.max(1, Math.ceil((text.length * approxCharWidth) / maxWidth))
  return { width, height: Math.ceil(lines * lineHeight) }
}

export function computeLayout(
  data: {
    title: string
    subtitle?: string
    key_metrics?: Array<{ label: string; value: string; unit?: string }>
    blocks?: Array<
      | { type: 'text'; content: string; style?: { fontSize?: number; fontWeight?: string } }
      | { type: 'chart'; chartType: string; data?: unknown[]; option?: Record<string, unknown> }
      | { type: 'image_placeholder'; width: number; height: number; x: number; y: number; theme_hint?: string; image_url?: string }
    >
  },
  measureText: (text: string, fontSize: number, maxWidth: number) => { width: number; height: number },
  options?: { canvasWidth?: number; canvasHeight?: number }
): LayoutResult {
  const maxTextWidth = getMaxTextWidth(options?.canvasWidth ?? 0)
  let y = PADDING
  const blocks: LayoutBlock[] = []
  let contentWidth = maxTextWidth + PADDING * 2

  // 标题
  const titleMeas = measureText(data.title, TITLE_FONT_SIZE, maxTextWidth)
  blocks.push({
    type: 'text',
    x: PADDING,
    y,
    width: titleMeas.width,
    height: titleMeas.height,
    content: data.title,
    fontSize: TITLE_FONT_SIZE,
    fontWeight: 'bold',
  })
  y += titleMeas.height + BLOCK_GAP

  // 副标题
  if (data.subtitle) {
    const subMeas = measureText(data.subtitle, SUBTITLE_FONT_SIZE, maxTextWidth)
    blocks.push({
      type: 'text',
      x: PADDING,
      y,
      width: subMeas.width,
      height: subMeas.height,
      content: data.subtitle,
      fontSize: SUBTITLE_FONT_SIZE,
    })
    y += subMeas.height + BLOCK_GAP
  }

  // 关键指标（一行多列）
  if (data.key_metrics && data.key_metrics.length > 0) {
    const metricLineHeight = Math.ceil(BODY_FONT_SIZE * LINE_HEIGHT)
    const metricBlockHeight = metricLineHeight * data.key_metrics.length + 8
    blocks.push({
      type: 'text',
      x: PADDING,
      y,
    width: maxTextWidth,
    height: metricBlockHeight,
    content: data.key_metrics.map((m) => `${m.label}: ${m.value}${m.unit ?? ''}`).join('  |  '),
      fontSize: BODY_FONT_SIZE,
    })
    y += metricBlockHeight + BLOCK_GAP
  }

  // blocks 中的各项
  const list = data.blocks ?? []
  for (const blk of list) {
    if (blk.type === 'text') {
      const fontSize = blk.style?.fontSize ?? BODY_FONT_SIZE
      const meas = measureText(blk.content, fontSize, maxTextWidth)
      blocks.push({
        type: 'text',
        x: PADDING,
        y,
        width: meas.width,
        height: meas.height,
        content: blk.content,
        fontSize,
        fontWeight: blk.style?.fontWeight,
      })
      y += meas.height + BLOCK_GAP
    } else if (blk.type === 'chart') {
      const chartHeight = 200
      const chartWidth = Math.min(maxTextWidth, 400)
      blocks.push({
        type: 'chart',
        x: PADDING,
        y,
        width: chartWidth,
        height: chartHeight,
        chartType: blk.chartType,
        data: blk.data,
        option: blk.option,
      })
      y += chartHeight + BLOCK_GAP
    } else if (blk.type === 'image_placeholder') {
      blocks.push({
        type: 'image_placeholder',
        x: PADDING,
        y,
        width: blk.width,
        height: blk.height,
        theme_hint: blk.theme_hint,
        image_url: blk.image_url,
      })
      y += blk.height + BLOCK_GAP
      contentWidth = Math.max(contentWidth, PADDING + blk.width)
    }
  }

  const contentHeight = y + PADDING
  const width = options?.canvasWidth && options.canvasWidth > 0 ? options.canvasWidth : contentWidth
  const height = options?.canvasHeight && options.canvasHeight > 0 ? options.canvasHeight : contentHeight
  return {
    width,
    height,
    blocks,
    /** 文字安全区宽度（画布内左右留白后可用于换行的宽度），供前端 Textbox 自适应换行 */
    maxTextWidth,
  }
}
