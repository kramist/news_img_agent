/**
 * 白模画布预设尺寸（适合手机阅读的长图等）
 * height=0 表示仅限宽度，高度随内容自适应
 */
export interface CanvasPreset {
  id: string
  name: string
  width: number
  height: number
  description?: string
}

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: 'auto', name: '自适应', width: 0, height: 0, description: '宽高均按内容' },
  { id: 'width-only-750', name: '仅限宽 750', width: 750, height: 0, description: '宽固定，高随内容' },
  { id: 'width-only-900', name: '仅限宽 900', width: 900, height: 0, description: '宽固定，高随内容' },
  { id: 'width-only-1080', name: '仅限宽 1080', width: 1080, height: 0, description: '宽固定，高随内容' },
  { id: 'mobile-portrait', name: '手机竖版 750×1334', width: 750, height: 1334, description: 'iPhone 竖屏' },
  { id: 'mobile-long', name: '手机长图 750×3000', width: 750, height: 3000, description: '长文/长图' },
  { id: 'mobile-long-2', name: '手机长图 750×5000', width: 750, height: 5000 },
  { id: 'wechat', name: '微信头图 900×500', width: 900, height: 500 },
  { id: 'wechat-vertical', name: '微信竖图 1080×1920', width: 1080, height: 1920 },
]

export const DEFAULT_PRESET_ID = 'width-only-750'

export function getPresetById(id: string): CanvasPreset | undefined {
  return CANVAS_PRESETS.find((p) => p.id === id)
}
