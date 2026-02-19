import { useEffect, useRef } from 'react'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'

export interface EChartBlockProps {
  width: number
  height: number
  chartType: string
  data?: unknown[]
  option?: Record<string, unknown>
}

function buildOption(chartType: string, data?: unknown[], customOption?: Record<string, unknown>): EChartsOption {
  if (customOption && Object.keys(customOption).length > 0) {
    return customOption as EChartsOption
  }
  const seriesType = chartType === 'pie' ? 'pie' : chartType === 'line' ? 'line' : 'bar'
  const arr = Array.isArray(data) && data.length > 0 ? data : [0, 0, 0]
  if (seriesType === 'pie') {
    const items = arr.map((v, i) => (typeof v === 'object' && v !== null && 'name' in v && 'value' in v
      ? v as { name: string; value: number }
      : { name: `项${i + 1}`, value: Number(v) || 0 }))
    return { series: [{ type: 'pie', radius: '60%', data: items }] }
  }
  const xData = arr.map((_, i) => `类${i + 1}`)
  const yData = arr.map((v) => Number(v) || 0)
  return {
    xAxis: { type: 'category', data: xData },
    yAxis: { type: 'value' },
    series: [{ type: seriesType, data: yData }],
    grid: { left: 40, right: 24, top: 24, bottom: 24 },
  }
}

export function EChartBlock({ width, height, chartType, data, option }: EChartBlockProps) {
  const divRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (!divRef.current || width <= 0 || height <= 0) return
    const chart = echarts.init(divRef.current, undefined, { renderer: 'canvas' })
    chartRef.current = chart
    const opts = buildOption(chartType, data, option)
    chart.setOption(opts)
    return () => {
      chart.dispose()
      chartRef.current = null
    }
  }, [chartType, data, option, width, height])

  useEffect(() => {
    chartRef.current?.resize()
  }, [width, height])

  return <div ref={divRef} style={{ width, height }} />
}
