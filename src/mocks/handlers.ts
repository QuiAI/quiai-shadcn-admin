import { HttpResponse, http } from 'msw'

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
  http.get('/api/v1/orders', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status') ?? 'all'
    const filtered = status === 'all' ? MOCK_ORDERS : MOCK_ORDERS.filter((o) => o.status === status)
    return HttpResponse.json({ items: filtered, total: filtered.length })
  }),
]
