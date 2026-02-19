/**
 * 与后端 InfographicSchema 完全对齐的 TypeScript 类型（Phase 1 权威）
 */

export interface KeyMetric {
  label: string
  value: string
  unit?: string
}

export interface TextBlockStyle {
  fontSize?: number
  fontWeight?: string
}

export interface TextBlock {
  type: 'text'
  content: string
  style?: TextBlockStyle
}

export interface ChartBlock {
  type: 'chart'
  chartType: string
  data?: unknown[]
  option?: Record<string, unknown>
}

export interface ImagePlaceholderBlock {
  type: 'image_placeholder'
  width: number
  height: number
  x: number
  y: number
  theme_hint?: string
  /** Phase 3: 生图后填入的 URL */
  image_url?: string
}

export type Block = TextBlock | ChartBlock | ImagePlaceholderBlock

export interface InfographicData {
  title: string
  subtitle?: string
  key_metrics?: KeyMetric[]
  layout?: string
  blocks: Block[]
}
