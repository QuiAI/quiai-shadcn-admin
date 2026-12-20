import type { LineSeriesOption, PieSeriesOption } from 'echarts/charts'
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption,
} from 'echarts/components'
import type { ComposeOption } from 'echarts/core'

const units = { visits: '', turnover: '$', downloads: '', transactions: '' }
const numberFormat = new Intl.NumberFormat('en-US')

export function formatHomeMetric(
  key: 'visits' | 'turnover' | 'downloads' | 'transactions',
  value: number,
): string {
  return units[key] + numberFormat.format(value)
}

export type HomeOverview = {
  summary: { projects: number; todos: { completed: number; total: number }; messages: number }
  metrics: Record<keyof typeof units, number>
  news: { id: number; time: string; zh: string; en: string }[]
}

const lines = [
  { key: 'downloads', zh: '下载量', en: 'Downloads' },
  { key: 'registrations', zh: '注册量', en: 'Registrations' },
] as const
const segments = [
  { key: 'study', zh: '学习', en: 'Study' },
  { key: 'entertainment', zh: '娱乐', en: 'Entertainment' },
  { key: 'work', zh: '工作', en: 'Work' },
  { key: 'rest', zh: '休息', en: 'Rest' },
] as const

export const chartItems = { trend: lines, pie: segments }

export type HomeCharts = {
  trend: { time: string; downloads: number; registrations: number }[]
  schedule: Record<(typeof segments)[number]['key'], number>
}

type HomeResponse<T> = { get: { responses: { 200: { content: { 'application/json': T } } } } }

declare module '@/sdk/schema' {
  interface paths {
    '/api/v1/home/overview': HomeResponse<HomeOverview>
    '/api/v1/home/charts': HomeResponse<HomeCharts>
  }
}

type ChartOption = ComposeOption<
  | LineSeriesOption
  | PieSeriesOption
  | GridComponentOption
  | LegendComponentOption
  | TooltipComponentOption
>

export function homeChartOptions(
  kind: 'trend' | 'pie',
  data: HomeCharts,
  english: boolean,
  compact: boolean,
  color: (token: string) => string,
  hidden: ReadonlySet<string>,
) {
  const locale = english ? 'en' : 'zh'
  const items = chartItems[kind]
  const surface = color('--color-card')
  const text = color('--color-foreground')
  const muted = color('--color-muted-foreground')
  const border = color('--color-border')
  const legend: LegendComponentOption = {
    data: items.map((item) => item[locale]),
    selected: Object.fromEntries(items.map((item) => [item[locale], !hidden.has(item.key)])),
    left: 'center',
    itemWidth: compact ? 14 : 24,
    itemGap: compact ? 8 : 14,
    textStyle: { color: text },
    inactiveColor: muted,
  }
  const tooltip: TooltipComponentOption = {
    confine: true,
    backgroundColor: surface,
    borderColor: border,
    textStyle: { color: text },
  }
  const option: ChartOption = { animation: false }
  if (kind === 'trend') {
    option.legend = { ...legend, top: 0, bottom: 'auto' }
    option.tooltip = {
      ...tooltip,
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        label: { color: surface, backgroundColor: text },
        lineStyle: { color: muted },
        crossStyle: { color: muted },
      },
    }
    option.grid = { top: '15%', left: 52, right: 24, bottom: compact ? 52 : 32 }
    option.xAxis = {
      type: 'category',
      boundaryGap: false,
      data: data.trend.map((point) => point.time),
      axisLabel: { interval: 0, rotate: compact ? 55 : 0, color: muted },
      axisLine: { lineStyle: { color: muted } },
    }
    option.yAxis = {
      type: 'value',
      axisLabel: { color: muted },
      splitLine: { lineStyle: { color: border } },
    }
    option.series = lines.map(({ key, ...label }): LineSeriesOption => {
      const stroke = color(`--home-line-${key}`)
      return {
        id: key,
        name: label[locale],
        type: 'line',
        stack: 'Total',
        smooth: true,
        color: stroke,
        symbol: 'circle',
        itemStyle: { borderColor: surface, borderWidth: 1 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0.25, color: stroke },
              { offset: 1, color: surface },
            ],
          },
        },
        emphasis: { focus: 'series' },
        data: data.trend.map((point) => point[key]),
      }
    })
  } else {
    option.legend = { ...legend, bottom: '1%', top: 'auto', itemStyle: { borderWidth: 0 } }
    option.tooltip = { ...tooltip, trigger: 'item' }
    option.series = [
      {
        id: 'schedule',
        name: english ? 'Schedule' : '时间分配',
        type: 'pie',
        center: ['50%', compact ? '44%' : '48%'],
        radius: ['45%', '75%'],
        itemStyle: { borderRadius: 10, borderWidth: 1, borderColor: surface },
        label: { show: false, position: 'center', color: text },
        labelLine: { show: false },
        emphasis: { label: { show: true, fontSize: 12 } },
        data: segments.map(({ key, ...label }) => ({
          id: key,
          name: label[locale],
          value: data.schedule[key],
          itemStyle: { color: color(`--home-slice-${key}`) },
        })),
      },
    ]
  }
  return option
}
