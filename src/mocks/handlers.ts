import { HttpResponse, http } from 'msw'
import { demoAccounts, loginSchema, roleCodes } from '@/features/login/logic'
import type { PermissionCode } from '@/sdk'

const accounts = [
  { userId: 'soybean', role: 'super-admin', username: 'Soybean', password: '123456' },
  ...demoAccounts,
] as const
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
  http.get('/api/v1/orders', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status') ?? 'all'
    const filtered = status === 'all' ? MOCK_ORDERS : MOCK_ORDERS.filter((o) => o.status === status)
    return HttpResponse.json({ items: filtered, total: filtered.length })
  }),
]
