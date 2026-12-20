import { z } from 'zod'

export function validateUserSearch(input: {
  userName?: string
  userGender?: string | null
  nickName?: string
  userPhone?: string
  userEmail?: string
  status?: string | null
}): Partial<Record<'userPhone' | 'userEmail', string>> {
  const errors: Partial<Record<'userPhone' | 'userEmail', string>> = {}
  const phone = input.userPhone?.trim()
  const email = input.userEmail?.trim()
  if (
    phone &&
    !/^1(?:3\d|4[01456789]|5[012356789]|6[2567]|7[0-8]|8\d|9[012356789])\d{8}$/.test(phone)
  ) {
    errors.userPhone = '请输入正确的手机号'
  }
  if (email && !/^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/.test(email)) {
    errors.userEmail = '请输入正确的邮箱'
  }
  return errors
}

export function buildUserQuery(input: {
  current: number
  size: number
  userName?: string
  userGender?: string | null
  nickName?: string
  userPhone?: string
  userEmail?: string
  status?: string | null
}): {
  current: number
  size: number
  userName?: string
  userGender?: string
  nickName?: string
  userPhone?: string
  userEmail?: string
  status?: string
} {
  const query: UserQuery = { current: input.current, size: input.size }
  for (const key of userFields) {
    const value = input[key]?.trim()
    if (value) query[key] = value
  }
  return query
}

export function getUserRowIndex(current: number, size: number, rowIndex: number): number {
  return (current - 1) * size + rowIndex + 1
}

export function createUserDraft(row?: {
  userName?: string
  userGender?: string | null
  nickName?: string
  userPhone?: string
  userEmail?: string
  status?: string | null
  userRoles?: readonly string[] | null
}): {
  userName: string
  userGender: string | null
  nickName: string
  userPhone: string
  userEmail: string
  status: string | null
  userRoles: string[]
} {
  return {
    userName: row?.userName ?? '',
    userGender: row?.userGender ?? null,
    nickName: row?.nickName ?? '',
    userPhone: row?.userPhone ?? '',
    userEmail: row?.userEmail ?? '',
    status: row?.status ?? null,
    userRoles: [...(row?.userRoles ?? [])],
  }
}

export function validateUserDraft(input: {
  userName: string
  userGender?: string | null
  nickName?: string
  userPhone?: string
  userEmail?: string
  status: string | null
  userRoles?: readonly string[]
}): Partial<
  Record<'userName' | 'userGender' | 'userPhone' | 'userEmail' | 'status' | 'userRoles', string>
> {
  const errors: ReturnType<typeof validateUserDraft> = validateUserSearch(input)
  if (!input.userName.trim()) errors.userName = '请输入用户名'
  if (!input.status?.trim()) errors.status = '请选择用户状态'
  if (input.userRoles?.some((role) => !role.trim())) errors.userRoles = '请选择有效的用户角色'
  return errors
}

export function normalizeUserRoles(
  values: readonly string[],
  options: readonly { roleName: string; roleCode: string }[],
): string[] {
  const codes = new Map(options.map((option) => [option.roleName, option.roleCode]))
  // A row may already carry a code that isn't in the current list of enabled roles.
  const result = new Set<string>()
  for (const value of values) {
    const role = value.trim()
    if (role) result.add(codes.get(role) ?? role)
  }
  return [...result]
}

export function updateUserColumns(
  columns: readonly { key: string; visible: boolean; fixed: 'left' | 'right' | null }[],
  action:
    | { type: 'toggle'; key: string }
    | { type: 'toggleAll'; visible: boolean }
    | { type: 'move'; activeKey: string; overKey: string }
    | { type: 'pin'; key: string },
): { key: string; visible: boolean; fixed: 'left' | 'right' | null }[] {
  const next = columns.map((column) => ({ ...column }))
  if (action.type === 'move') {
    const from = next.findIndex((column) => column.key === action.activeKey)
    const to = next.findIndex((column) => column.key === action.overKey)
    if (from >= 0 && to >= 0 && from !== to) {
      const [item] = next.splice(from, 1)
      if (item) next.splice(to, 0, item)
    }
  } else {
    for (const column of next) {
      if (action.type === 'toggleAll') column.visible = action.visible
      else if (column.key === action.key) {
        if (action.type === 'toggle') column.visible = !column.visible
        else
          column.fixed =
            column.fixed === 'left' ? 'right' : column.fixed === 'right' ? null : 'left'
      }
    }
  }
  return next
}

export function getScrollX(
  columns: readonly { width: number; visible: boolean }[],
  selectionWidth: number,
): number {
  return columns.reduce(
    (width, column) => width + (column.visible ? column.width : 0),
    selectionWidth,
  )
}

export function resolveUserDeleteIds(
  input:
    | { mode: 'single'; id: string | number }
    | { mode: 'batch'; checkedRowKeys: readonly (string | number)[] },
): (string | number)[] {
  return input.mode === 'single' ? [input.id] : [...new Set(input.checkedRowKeys)]
}

export function resolveUserPageAfterDelete(
  current: number,
  size: number,
  total: number,
  deletedCount: number,
): number {
  return Math.max(1, Math.min(current, Math.ceil((total - deletedCount) / size)))
}

export function isCurrentUserRequest(
  request: { identityKey: string; requestId: number },
  active: { identityKey: string; requestId: number },
): boolean {
  return request.identityKey === active.identityKey && request.requestId === active.requestId
}

export const userFields = [
  'userName',
  'userGender',
  'nickName',
  'userPhone',
  'userEmail',
  'status',
] as const
export type UserQuery = ReturnType<typeof buildUserQuery>
export type UserDraft = ReturnType<typeof createUserDraft>
export type UserRow = UserDraft & { id: string | number }

export const userDraftSchema = z.object({
  userName: z.string().trim(),
  userGender: z.string().nullable(),
  nickName: z.string().trim(),
  userPhone: z.string().trim(),
  userEmail: z.string().trim(),
  status: z.string().nullable(),
  userRoles: z.array(z.string()),
})

type Json<T> = { content: { 'application/json': T } }
type ResponseBody<T> = { responses: { 200: Json<T>; 500: Json<{ message: string }> } }
type UserList = { current: number; size: number; records: UserRow[]; total: number }

declare module '@/sdk/schema' {
  interface paths {
    '/api/v1/users': {
      get: { parameters: { query: UserQuery & { mock500?: number } } } & ResponseBody<UserList>
      post: { requestBody: Json<UserDraft> } & ResponseBody<UserRow>
      put: { requestBody: Json<UserRow> } & ResponseBody<UserRow>
      delete: { requestBody: Json<{ ids: (string | number)[] }> } & ResponseBody<{
        deletedCount: number
      }>
    }
  }
}
