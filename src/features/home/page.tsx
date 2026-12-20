import { Link } from '@tanstack/react-router'
import { ChartColumn, CircleDollarSign, Download, ShieldCheck, ShoppingBag } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useAuthStore, type PermissionCode } from '@/sdk'

const permissionLabels: Record<PermissionCode, [string, string]> = {
  'admin:all': ['全部权限', 'Full access'],
  'order:read': ['查看订单', 'View orders'],
  'order:write': ['编辑订单', 'Edit orders'],
  'order:delete': ['删除订单', 'Delete orders'],
}

const metrics = [
  { label: ['访问量', 'Visits'], value: '9,725', Icon: ChartColumn },
  { label: ['成交额', 'Turnover'], value: '$1,026', Icon: CircleDollarSign },
  { label: ['下载量', 'Downloads'], value: '970,925', Icon: Download },
  { label: ['成交量', 'Orders'], value: '9,527', Icon: ShoppingBag },
]

const downloads = [4623, 6145, 6268, 6411, 1890, 4251, 2978, 3880, 3606, 4311]
const registrations = [2208, 2016, 2916, 4512, 8281, 2008, 1963, 2367, 2956, 678]
const totals = downloads.map((value, index) => value + (registrations[index] ?? 0))
const times = downloads.map((_, index) => String(6 + index * 2).padStart(2, '0') + ':00')

function drawTrend(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  const { clientWidth: width, clientHeight: height } = canvas
  if (!ctx || !width || !height) return
  const scale = window.devicePixelRatio
  canvas.width = width * scale
  canvas.height = height * scale
  ctx.scale(scale, scale)
  const styles = getComputedStyle(canvas)
  const color = (name: string) => styles.getPropertyValue(name).trim()
  const x = (i: number) => 46 + (i * (width - 70)) / (times.length - 1)
  const y = (value: number) => height - 28 - (value * (height - 44)) / 12000
  ctx.font = '12px system-ui'
  ctx.fillStyle = color('--color-muted-foreground')
  ctx.textAlign = 'right'
  ctx.strokeStyle = color('--color-border')
  for (let value = 0; value <= 12000; value += 3000) {
    ctx.fillText(value.toLocaleString('en-US'), 38, y(value) + 4)
    ctx.beginPath()
    ctx.moveTo(x(0), y(value))
    ctx.lineTo(x(times.length - 1), y(value))
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  times.forEach((time, index) => {
    if (width >= 460 || index % 3 === 0) ctx.fillText(time, x(index), height - 5)
  })
  function series(context: CanvasRenderingContext2D, values: number[], stroke: string) {
    const line = new Path2D()
    values.forEach((value, index) => {
      const previous = values[index - 1]
      if (previous === undefined) line.moveTo(x(index), y(value))
      else {
        const mid = x(index - 0.5)
        line.bezierCurveTo(mid, y(previous), mid, y(value), x(index), y(value))
      }
    })
    context.lineWidth = 2.5
    context.strokeStyle = stroke
    context.stroke(line)
    line.lineTo(x(values.length - 1), y(0))
    line.lineTo(x(0), y(0))
    const area = context.createLinearGradient(0, 0, 0, y(0))
    area.addColorStop(0, stroke)
    area.addColorStop(1, color('--color-card'))
    context.globalAlpha = 0.45
    context.fillStyle = area
    context.fill(line)
    context.globalAlpha = 1
    context.fillStyle = color('--color-card')
    context.lineWidth = 1.5
    values.forEach((value, index) => {
      context.beginPath()
      context.arc(x(index), y(value), 2.5, 0, 2 * Math.PI)
      context.fill()
      context.stroke()
    })
  }
  series(ctx, totals, color('--chart-mint'))
  series(ctx, downloads, color('--chart-blue'))
}

function Charts({ english }: { english: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const draw = () => drawTrend(canvas)
    const resize = new ResizeObserver(draw)
    const theme = new MutationObserver(draw)
    resize.observe(canvas)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      resize.disconnect()
      theme.disconnect()
    }
  }, [])
  const labels = english ? ['Downloads', 'Registrations'] : ['下载量', '注册量']
  const schedule = english ? ['Study', 'Leisure', 'Work', 'Rest'] : ['学习', '娱乐', '工作', '休息']
  return (
    <div className="home-charts">
      <Card className="min-w-0 justify-center gap-4 border-0 p-5">
        <div className="chart-legend">
          {labels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <canvas
          ref={ref}
          className="h-64 w-full min-w-0 md:h-90"
          role="img"
          aria-label={
            english ? 'Downloads and registrations by time' : '分时下载量和注册量堆叠趋势'
          }
        />
        <table className="sr-only">
          <thead>
            <tr>
              <th>{english ? 'Time' : '时间'}</th>
              {labels.map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {times.map((time, i) => (
              <tr key={time}>
                <th>{time}</th>
                <td>{downloads[i]}</td>
                <td>{registrations[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="home-schedule min-w-0 items-center justify-center gap-8 border-0 p-5">
        <div className="home-donut" aria-hidden="true">
          <span>{english ? 'Schedule' : '时间分配'}</span>
        </div>
        <div className="chart-legend">
          {schedule.map((label, index) => (
            <span key={label}>
              {label} {[20, 10, 40, 30][index]}%
            </span>
          ))}
        </div>
      </Card>
    </div>
  )
}

interface HomeProps {
  userName: string
  roles: string[]
  role: string
  english: boolean
}

export function HomePage({ userName, roles, role, english }: HomeProps) {
  const permissions = useAuthStore((state) => state.permissions)
  return (
    <div data-testid="home-page" className="home-overview grid gap-4">
      <Card className="home-welcome flex-row flex-wrap items-center gap-3 border-0 p-5">
        <div className="grid size-18 shrink-0 place-items-center rounded-full bg-secondary text-primary">
          <ShieldCheck className="size-8" aria-hidden="true" />
        </div>
        <div className="grid min-w-0 flex-1 basis-48 gap-2">
          <h1 className="text-lg font-semibold wrap-anywhere">
            {english ? 'Welcome back, ' : '欢迎回来，'}
            <span data-testid="home-username">{userName}</span>
          </h1>
          <div data-testid="home-roles" className="flex flex-wrap items-center gap-2 text-sm">
            {role}
            {roles.map((code) => (
              <Badge key={code} variant="secondary">
                {code}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm md:ml-auto">
          <span className="text-muted-foreground">{english ? 'Permissions' : '当前权限'}</span>
          <Button asChild variant="link">
            <Link to="/profile">{english ? 'Profile' : '个人资料'}</Link>
          </Button>
          {permissions.map((code) => (
            <Badge key={code} variant="outline">
              {permissionLabels[code][english ? 1 : 0]}
            </Badge>
          ))}
        </div>
      </Card>
      <Card className="home-metrics border-0 px-4 py-4">
        {metrics.map(({ label, value, Icon }) => (
          <div key={value}>
            <h2 className="text-base">{label[english ? 1 : 0]}</h2>
            <div className="mt-3 flex items-center justify-between text-3xl font-medium tabular-nums">
              <Icon className="size-8" aria-hidden="true" />
              {value}
            </div>
          </div>
        ))}
      </Card>
      <Charts english={english} />
    </div>
  )
}
