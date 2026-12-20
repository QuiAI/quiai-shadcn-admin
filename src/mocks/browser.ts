import { delay, getResponse, http, HttpResponse } from 'msw'
import type { Middleware } from 'openapi-fetch'
import { z } from 'zod'
import { demoAccounts, roleCodes } from '@/features/login/logic'
import {
  userDraftSchema,
  userFields,
  validateUserDraft,
  type UserRow,
} from '@/features/manage/logic'
import { fetchClient } from '@/sdk'
import { handlers } from './handlers'

const names = ['林晓', '陈宇', '周晨', '苏宁', '张远', '陆瑶', '顾安', '李明', '王悦', '杨帆']
let users: UserRow[] = Array.from({ length: 53 }, (_, index) => {
  const id = index + 1
  const account = demoAccounts[index]
  const userName = account?.username ?? `member${String(id).padStart(3, '0')}`
  return {
    id,
    userName,
    userGender: index % 2 ? '2' : '1',
    nickName: names[index % names.length] + (index < names.length ? '' : String(id)),
    userPhone: String(13800000000 + id),
    userEmail:
      index === 1 ? 'admin.operations@example.com' : `${userName.toLowerCase()}@example.com`,
    status: index % 4 === 3 ? '2' : '1',
    userRoles: account ? [roleCodes[account.role]] : index % 5 ? ['R_USER'] : ['R_ADMIN', 'R_USER'],
  }
})
let nextId = users.length + 1
const userId = z.union([z.string(), z.number()])
const validUser = (draft: Omit<UserRow, 'id'>) =>
  (draft.status === '1' || draft.status === '2') &&
  (draft.userGender === null || draft.userGender === '1' || draft.userGender === '2') &&
  !Object.keys(validateUserDraft(draft)).length
const newUser = userDraftSchema.refine(validUser)
const updatedUser = userDraftSchema.extend({ id: userId }).refine(validUser)
const deleteBody = z.object({ ids: z.array(userId).min(1) })
const invalidBody = () => HttpResponse.json({ message: '用户数据无效' }, { status: 400 })

const userHandlers = [
  http.get('/api/v1/users', async ({ request }) => {
    const params = new URL(request.url).searchParams
    const current = Number(params.get('current') || 1)
    const size = Number(params.get('size') || 10)
    await delay(160)
    if (params.get('mock500') === '1') {
      return HttpResponse.json({ message: '加载用户列表失败' }, { status: 500 })
    }
    const results = users.filter((user) =>
      userFields.every((field) => {
        const value = params.get(field)
        if (!value) return true
        if (field === 'status' || field === 'userGender') return user[field] === value
        return user[field].toLowerCase().includes(value.toLowerCase())
      }),
    )
    const records = results.slice((current - 1) * size, current * size)
    return HttpResponse.json({ current, size, total: results.length, records })
  }),
  http.post('/api/v1/users', async ({ request }) => {
    const draft = newUser.safeParse(await request.json())
    if (!draft.success) return invalidBody()
    const row = { id: nextId++, ...draft.data }
    users.unshift(row)
    return HttpResponse.json(row)
  }),
  http.put('/api/v1/users', async ({ request }) => {
    const result = updatedUser.safeParse(await request.json())
    if (!result.success) return invalidBody()
    const id = String(result.data.id)
    const index = users.findIndex((user) => String(user.id) === id)
    const existing = users[index]
    if (!existing) return HttpResponse.json({ message: '用户不存在' }, { status: 404 })
    const row = { ...result.data, id: existing.id }
    users[index] = row
    return HttpResponse.json(row)
  }),
  http.delete('/api/v1/users', async ({ request }) => {
    const result = deleteBody.safeParse(await request.json())
    if (!result.success) return invalidBody()
    const before = users.length
    const ids = new Set(result.data.ids.map(String))
    users = users.filter((user) => !ids.has(String(user.id)))
    return HttpResponse.json({ deletedCount: before - users.length })
  }),
]

// The template has no public/mockServiceWorker.js. Run MSW handlers at the SDK boundary.
export function startMocking() {
  const routes = [...handlers, ...userHandlers]
  const middleware: Middleware = {
    onRequest: ({ request }) => getResponse(routes, request),
  }
  fetchClient.use(middleware)
  import.meta.hot?.dispose(() => fetchClient.eject(middleware))
}
