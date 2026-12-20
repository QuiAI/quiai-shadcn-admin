import { HttpResponse, delay, http } from 'msw'
import type { HomeCharts, HomeOverview } from '@/features/home/logic'
import { defaultAccount, demoAccounts, loginSchema, roleCodes } from '@/features/login/logic'
import type { PermissionCode } from '@/sdk'
import { menuHandlers } from './menu'
import { roleHandlers } from './roles'

const accounts = [defaultAccount, ...demoAccounts]
const permissions: Record<(typeof accounts)[number]['role'], PermissionCode[]> = {
  'super-admin': ['admin:all'],
  admin: ['order:read', 'order:write'],
  user: ['order:read'],
}

const MOCK_ORDERS = [
  {
    id: 'ORD-1001',
    customer: '中德智能',
    amount: 12800,
    status: 'paid',
    createdAt: '2026-12-18T08:00:00Z',
  },
  {
    id: 'ORD-1002',
    customer: '星辰制造',
    amount: 5600,
    status: 'pending',
    createdAt: '2026-12-18T10:30:00Z',
  },
  {
    id: 'ORD-1003',
    customer: '云帆物流',
    amount: 9400,
    status: 'cancelled',
    createdAt: '2026-12-18T12:15:00Z',
  },
]

export const handlers = [
  ...menuHandlers,
  ...roleHandlers,
  http.post('/api/v1/auth/login', async ({ request }) => {
    const { data } = loginSchema.safeParse(await request.json().catch(() => null))
    const account = accounts.find(
      ({ username, password }) =>
        username.toLowerCase() === data?.username.toLowerCase() && password === data.password,
    )
    if (!account) return HttpResponse.json({ message: '用户名或密码错误' }, { status: 401 })
    return HttpResponse.json({ token: `demo-${account.userId}` })
  }),
  http.get('/api/v1/auth/me', ({ request }) => {
    const authorization = request.headers.get('Authorization')
    const account = accounts.find(({ userId }) => authorization === `Bearer demo-${userId}`)
    if (!account) return HttpResponse.json({ message: '登录已失效' }, { status: 401 })
    const { userId, username, role } = account
    return HttpResponse.json({
      userId,
      username,
      role,
      roles: [roleCodes[role]],
      permissions: permissions[role],
    })
  }),
  http.get('/api/v1/home/overview', () =>
    HttpResponse.json({
      summary: { projects: 25, todos: { completed: 4, total: 16 }, messages: 12 },
      metrics: { visits: 9725, turnover: 1026, downloads: 970925, transactions: 9527 },
      news: [
        {
          id: 1,
          time: '2021-05-28 22:22:22',
          zh: 'Soybean 创建了开源项目 Soybean Admin',
          en: 'Soybean created the open-source project Soybean Admin',
        },
        {
          id: 2,
          time: '2021-10-27 10:24:54',
          zh: 'Soybean 提交了首版工作台设计',
          en: 'Soybean submitted the first dashboard design',
        },
        {
          id: 3,
          time: '2021-10-31 22:43:12',
          zh: 'Soybean 为工作台添加了数据图表',
          en: 'Soybean added charts to the dashboard',
        },
        {
          id: 4,
          time: '2021-11-03 20:33:31',
          zh: 'Soybean 更新了暗色主题配色',
          en: 'Soybean updated the dark theme palette',
        },
        {
          id: 5,
          time: '2021-11-07 22:45:32',
          zh: 'Soybean 完善了中英文切换功能',
          en: 'Soybean improved switching between Chinese and English',
        },
      ],
    } satisfies HomeOverview),
  ),
  http.get('/api/v1/home/charts', async () => {
    await delay(1000)
    return HttpResponse.json({
      trend: [
        { time: '06:00', downloads: 4623, registrations: 2208 },
        { time: '08:00', downloads: 6145, registrations: 2016 },
        { time: '10:00', downloads: 6268, registrations: 2916 },
        { time: '12:00', downloads: 6411, registrations: 4512 },
        { time: '14:00', downloads: 1890, registrations: 8281 },
        { time: '16:00', downloads: 4251, registrations: 2008 },
        { time: '18:00', downloads: 2978, registrations: 1963 },
        { time: '20:00', downloads: 3880, registrations: 2367 },
        { time: '22:00', downloads: 3606, registrations: 2956 },
        { time: '24:00', downloads: 4311, registrations: 678 },
      ],
      schedule: { study: 20, entertainment: 10, work: 40, rest: 30 },
    } satisfies HomeCharts)
  }),
  http.get('/api/v1/orders', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status') ?? 'all'
    const filtered = status === 'all' ? MOCK_ORDERS : MOCK_ORDERS.filter((o) => o.status === status)
    return HttpResponse.json({ items: filtered, total: filtered.length })
  }),
]
