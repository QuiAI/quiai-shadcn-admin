import { Link } from '@tanstack/react-router'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { init, use as registerCharts, type ECharts } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import {
  ChartColumn,
  CircleDollarSign,
  CodeXml,
  FileDown,
  Lightbulb,
  PenTool,
  ShoppingBag,
  Smile,
  Sparkles,
  Sprout,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { $api, useAuthStore, type PermissionCode } from '@/sdk'
import {
  chartItems,
  formatHomeMetric,
  homeChartOptions,
  type HomeCharts,
  type HomeOverview,
} from './logic'
import '@/styles/home.css'

registerCharts([
  CanvasRenderer,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  LineChart,
  PieChart,
])

interface HomeProps {
  userName: string
  roles: string[]
  role: string
  english: boolean
}

const permissionLabels: Record<PermissionCode, [string, string]> = {
  'admin:all': ['全部权限', 'Full access'],
  'order:read': ['查看订单', 'View orders'],
  'order:write': ['编辑订单', 'Edit orders'],
  'order:delete': ['删除订单', 'Delete orders'],
}

function SoybeanAvatar() {
  return (
    <span className="home-avatar" aria-hidden="true">
      <Sprout />
      <Smile />
    </span>
  )
}

function Welcome({
  userName,
  role,
  roles,
  english,
  summary,
}: HomeProps & {
  summary?: HomeOverview['summary']
}) {
  const permissions = useAuthStore((state) => state.permissions)
  const stats = [
    {
      key: 'projects',
      testId: 'home-summary-projects',
      label: english ? 'Projects' : '项目数',
      value: summary?.projects,
    },
    {
      key: 'todos',
      testId: 'home-summary-todos',
      label: english ? 'To-do' : '待办',
      value: summary && `${summary.todos.completed}/${summary.todos.total}`,
    },
    {
      key: 'messages',
      testId: 'home-summary-messages',
      label: english ? 'Message' : '消息',
      value: summary?.messages,
    },
  ]
  return (
    <Card data-testid="home-welcome" className="home-banner border-0">
      <div className="flex min-w-0 items-center gap-3">
        <SoybeanAvatar />
        <div className="min-w-0">
          <h1 className="text-lg leading-7 font-semibold wrap-anywhere">
            {english ? 'Good morning, ' : '早安，'}
            <span data-testid="home-username">{userName}</span>
            {english ? '! Have a great day!' : '，今天又是充满活力的一天！'}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <p className="leading-7.5">
              {english ? 'Sunny today, 20–28°C' : '今天天气晴朗，20–28°C'}
            </p>
            <div data-testid="home-roles" className="flex flex-wrap items-center gap-1.5">
              {role}
              {roles.map((code) => (
                <Badge key={code} variant="secondary">
                  {code}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span>{english ? 'Permissions' : '当前权限'}</span>
              {permissions.map((code) => (
                <Badge key={code} variant="outline">
                  {permissionLabels[code][english ? 1 : 0]}
                </Badge>
              ))}
            </div>
            <Button asChild variant="link" size="xs" className="px-0">
              <Link to="/profile">{english ? 'Profile' : '个人资料'}</Link>
            </Button>
          </div>
        </div>
      </div>
      <dl className="home-summary">
        {stats.map(({ key, testId, label, value }) => (
          <div key={key} data-testid={testId}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl tabular-nums">{value ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

const metrics = [
  { key: 'visits', testId: 'home-kpi-visits', zh: '访问量', en: 'Visits', Icon: ChartColumn },
  {
    key: 'turnover',
    testId: 'home-kpi-turnover',
    zh: '成交额',
    en: 'Turnover',
    Icon: CircleDollarSign,
  },
  { key: 'downloads', testId: 'home-kpi-downloads', zh: '下载量', en: 'Downloads', Icon: FileDown },
  {
    key: 'transactions',
    testId: 'home-kpi-transactions',
    zh: '成交量',
    en: 'Transactions',
    Icon: ShoppingBag,
  },
] as const

function MetricValue({ name, value }: { name: keyof HomeOverview['metrics']; value: number }) {
  const [current, setCurrent] = useState(1)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCurrent(value)
      return
    }
    const start = performance.now()
    let frame: number
    const count = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / 800)
      setCurrent(progress === 1 ? value : Math.round(value + (1 - value) * (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(count)
    }
    frame = requestAnimationFrame(count)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span>{formatHomeMetric(name, current)}</span>
}

function Metrics({ values, english }: { values: HomeOverview['metrics']; english: boolean }) {
  return (
    <Card className="home-kpis border-0 p-4">
      {metrics.map(({ key, testId, zh, en, Icon }) => (
        <div key={key} data-testid={testId} data-metric={key}>
          <h2 className="text-base leading-6">{english ? en : zh}</h2>
          <div className="mt-3 flex items-center justify-between text-3xl leading-10.5 tabular-nums">
            <Icon className="size-8" strokeWidth={1.7} aria-hidden="true" />
            <MetricValue name={key} value={values[key]} />
          </div>
        </div>
      ))}
    </Card>
  )
}

function ChartPanel({
  kind,
  data,
  english,
}: {
  kind: 'trend' | 'pie'
  data: HomeCharts
  english: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<ECharts | null>(null)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set<string>())
  const items = chartItems[kind]
  const locale = english ? 'en' : 'zh'

  useLayoutEffect(() => {
    if (!host.current) return
    const chart = init(host.current)
    instance.current = chart
    return () => {
      chart.dispose()
      instance.current = null
    }
  }, [])

  useLayoutEffect(() => {
    const element = host.current
    const chart = instance.current
    if (!element || !chart) return
    const breakpoint = kind === 'trend' ? 500 : 380
    let compact = chart.getWidth() < breakpoint
    const render = (lazyUpdate = false) => {
      const styles = getComputedStyle(element)
      const color = (token: string) => styles.getPropertyValue(token).trim()
      const option = homeChartOptions(kind, data, english, compact, color, hidden)
      chart.setOption(option, { notMerge: true, lazyUpdate })
    }
    render()
    // ECharts reports translated names. Keep selections by key across locale and palette changes.
    const remember = (event: unknown) => {
      const { selected } = event as { selected: Record<string, boolean> }
      setHidden(new Set(items.filter((item) => !selected[item[locale]]).map((item) => item.key)))
    }
    chart.on('legendselectchanged', remember)
    let frame: number | null = null
    const resize = () => {
      frame = null
      const { width, height } = element.getBoundingClientRect()
      // Compare with the canvas, so successive sub-pixel changes accumulate.
      if (Math.abs(width - chart.getWidth()) < 2 && Math.abs(height - chart.getHeight()) < 2) return
      const nextCompact = width < breakpoint
      if (compact !== nextCompact) {
        compact = nextCompact
        // Let resize apply the new layout in the same update.
        render(true)
      }
      chart.resize({ width, height })
    }
    const size = new ResizeObserver(() => {
      if (frame === null) frame = requestAnimationFrame(resize)
    })
    size.observe(element)
    const theme = new MutationObserver(() => render())
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      size.disconnect()
      if (frame !== null) cancelAnimationFrame(frame)
      theme.disconnect()
      if (!chart.isDisposed()) chart.off('legendselectchanged', remember)
    }
  }, [kind, data, english, items, locale, hidden])

  return (
    <Card className="home-chart-card relative min-w-0 justify-center gap-0 border-0">
      <div
        ref={host}
        data-testid={kind === 'trend' ? 'home-trend-chart' : 'home-pie-chart'}
        className="h-90 w-full min-w-0"
        role="img"
        aria-label={
          kind === 'trend'
            ? english
              ? 'Downloads and registrations by time'
              : '分时下载量和注册量堆叠趋势'
            : english
              ? 'Schedule'
              : '时间分配'
        }
      />
      <div className="home-legend-keys">
        {items.map((item) => (
          <Button
            key={item.key}
            size="xs"
            variant="outline"
            aria-pressed={!hidden.has(item.key)}
            onClick={() =>
              instance.current?.dispatchAction({ type: 'legendToggleSelect', name: item[locale] })
            }
          >
            {item[locale]}
          </Button>
        ))}
      </div>
      {kind === 'trend' ? (
        <table className="sr-only">
          <thead>
            <tr>
              <th>{english ? 'Time' : '时间'}</th>
              {chartItems.trend.map((item) => (
                <th key={item.key}>{item[locale]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.trend.map((point) => (
              <tr key={point.time}>
                <th>{point.time}</th>
                {chartItems.trend.map((item) => (
                  <td key={item.key}>{point[item.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul className="sr-only">
          {chartItems.pie.map((item) => (
            <li key={item.key}>
              {item[locale]} {data.schedule[item.key]}%
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function ProjectNews({ news, english }: { news: HomeOverview['news']; english: boolean }) {
  return (
    <Card data-testid="home-project-news" className="min-w-0 gap-0 border-0 py-0">
      <CardHeader className="flex items-center justify-between border-b border-border px-4 py-3 [.border-b]:pb-3">
        <CardTitle className="text-base">{english ? 'Project news' : '项目动态'}</CardTitle>
        <Button
          data-testid="home-project-news-more"
          type="button"
          variant="link"
          size="xs"
          className="px-0"
        >
          {english ? 'More news' : '更多动态'}
        </Button>
      </CardHeader>
      <CardContent className="px-4 py-3">
        <ul className="divide-y divide-border">
          {news.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <SoybeanAvatar />
              <div className="min-w-0">
                <p className="text-base wrap-anywhere">{item[english ? 'en' : 'zh']}</p>
                <time dateTime={item.time.replace(' ', 'T')} className="text-muted-foreground">
                  {item.time}
                </time>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function Creativity({ english }: { english: boolean }) {
  return (
    <Card data-testid="home-creativity" className="min-w-0 gap-0 border-0 p-4">
      <CardTitle className="text-base">{english ? 'Creativity' : '创意'}</CardTitle>
      <div className="grid flex-1 place-items-center">
        <div aria-hidden="true" className="home-art">
          <div className="home-sketch">
            <Lightbulb />
          </div>
          <CodeXml />
          <PenTool />
          <Sparkles />
        </div>
      </div>
    </Card>
  )
}

export function HomePage(props: HomeProps) {
  const { english } = props
  const overview = $api.useQuery('get', '/api/v1/home/overview')
  const charts = $api.useQuery('get', '/api/v1/home/charts')
  const retry = (reload: () => Promise<unknown>) => (
    <Button variant="outline" onClick={() => void reload()}>
      {english ? 'Unable to load. Try again' : '加载失败，点击重试'}
    </Button>
  )
  return (
    <div data-testid="home-page" className="home-dashboard grid min-w-0 gap-4">
      <Welcome {...props} summary={overview.data?.summary} />
      {overview.data ? (
        <Metrics values={overview.data.metrics} english={english} />
      ) : overview.isError ? (
        retry(overview.refetch)
      ) : (
        <Skeleton className="h-30.5" />
      )}
      <div className="home-pair">
        {charts.data ? (
          <>
            <ChartPanel kind="trend" data={charts.data} english={english} />
            <ChartPanel kind="pie" data={charts.data} english={english} />
          </>
        ) : charts.isError ? (
          retry(charts.refetch)
        ) : (
          <>
            <Skeleton className="h-110" />
            <Skeleton className="h-110" />
          </>
        )}
      </div>
      <div className="home-pair">
        {overview.data ? (
          <ProjectNews news={overview.data.news} english={english} />
        ) : overview.isPending ? (
          <Skeleton className="h-110" />
        ) : null}
        <Creativity english={english} />
      </div>
    </div>
  )
}
