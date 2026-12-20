import { z } from 'zod'

export function createRoleSearch(): {
  roleName: string
  roleCode: string
  status: '1' | '2' | null
} {
  return { roleName: '', roleCode: '', status: null }
}

export function buildRoleQuery(input: {
  roleName: string
  roleCode: string
  status: '1' | '2' | null
}): { roleName?: string; roleCode?: string; status?: '1' | '2' } {
  const roleName = input.roleName.trim()
  const roleCode = input.roleCode.trim()
  return {
    ...(roleName && { roleName }),
    ...(roleCode && { roleCode }),
    ...(input.status === '1' || input.status === '2' ? { status: input.status } : {}),
  }
}

export function createRoleDraft(
  role?: {
    id: number
    roleName: string
    roleCode: string
    status: '1' | '2'
    roleDesc?: string
  } | null,
): {
  id: number | null
  roleName: string
  roleCode: string
  status: '1' | '2' | null
  roleDesc: string
} {
  return {
    id: role?.id ?? null,
    roleName: role?.roleName ?? '',
    roleCode: role?.roleCode ?? '',
    status: role?.status ?? null,
    roleDesc: role?.roleDesc ?? '',
  }
}

export function validateRoleDraft(input: {
  roleName: string
  roleCode: string
  status: '1' | '2' | null
  roleDesc?: string
}): Partial<Record<'roleName' | 'roleCode' | 'status', string>> {
  const errors: Partial<Record<'roleName' | 'roleCode' | 'status', string>> = {}
  if (!input.roleName.trim()) errors.roleName = '请输入角色名称'
  if (!input.roleCode.trim()) errors.roleCode = '请输入角色编码'
  if (input.status !== '1' && input.status !== '2') errors.status = '请选择角色状态'
  return errors
}

const widths = {
  selection: 48,
  index: 64,
  roleName: 120,
  roleCode: 120,
  roleDesc: 120,
  status: 100,
  operate: 130,
}

export function getScrollX(
  visibleColumns: readonly (
    | 'selection'
    | 'index'
    | 'roleName'
    | 'roleCode'
    | 'roleDesc'
    | 'status'
    | 'operate'
  )[],
): number {
  return visibleColumns.reduce((sum, key) => sum + widths[key], 0)
}

function sorted(ids: Set<number>) {
  return [...ids].sort((a, b) => a - b)
}

type MenuLink = { id: number; parentId: number | null }

// Only leaf checks are authoritative. Derive every ancestor after a change or a reload.
export function menuState(
  nodes: readonly MenuLink[],
  checkedIds: readonly number[],
  toggle?: { id: number; checked: boolean },
) {
  const children = new Map<number, number[]>()
  for (const { id, parentId } of nodes) {
    if (parentId === null) continue
    const siblings = children.get(parentId) ?? []
    siblings.push(id)
    children.set(parentId, siblings)
  }
  const selected = new Set(checkedIds)
  const full = new Set<number>()
  const partial = new Set<number>()
  function visit(id: number, inherited?: boolean) {
    const value = toggle?.id === id ? toggle.checked : inherited
    const branch = children.get(id)
    if (!branch) {
      if (value ?? selected.has(id)) full.add(id)
      return
    }
    for (const child of branch) visit(child, value)
    if (branch.every((child) => full.has(child))) full.add(id)
    else if (branch.some((child) => full.has(child) || partial.has(child))) partial.add(id)
  }
  const ids = new Set(nodes.map((node) => node.id))
  for (const { id, parentId } of nodes) {
    if (parentId === null || !ids.has(parentId)) visit(id)
  }
  return { checkedIds: sorted(full), halfCheckedIds: sorted(partial) }
}

export function toggleMenuPermission(
  nodes: readonly { id: number; parentId: number | null }[],
  checkedIds: readonly number[],
  menuId: number,
  checked: boolean,
): { checkedIds: number[]; halfCheckedIds: number[] } {
  return menuState(nodes, checkedIds, { id: menuId, checked })
}

export function toggleButtonPermission(
  checkedIds: readonly number[],
  buttonId: number,
  checked: boolean,
): number[] {
  const next = new Set(checkedIds)
  if (checked) next.add(buttonId)
  else next.delete(buttonId)
  return sorted(next)
}

export function createRoleAuthDraft(
  saved?: { home: string; menuIds: readonly number[]; buttonIds: readonly number[] } | null,
): { home: string; menuIds: number[]; buttonIds: number[] } {
  return saved
    ? { home: saved.home, menuIds: [...saved.menuIds], buttonIds: [...saved.buttonIds] }
    : {
        home: 'home',
        menuIds: Array.from({ length: 21 }, (_, i) => i + 1),
        buttonIds: [1, 2, 3, 4, 5],
      }
}

export function saveRoleAuth(
  saved: Readonly<
    Record<number, { home: string; menuIds: readonly number[]; buttonIds: readonly number[] }>
  >,
  roleId: number,
  change:
    | { type: 'menu'; home: string; menuIds: readonly number[] }
    | { type: 'button'; buttonIds: readonly number[] },
): Record<number, { home: string; menuIds: number[]; buttonIds: number[] }> {
  const next: Record<number, ReturnType<typeof createRoleAuthDraft>> = {}
  for (const [key, value] of Object.entries(saved)) next[Number(key)] = createRoleAuthDraft(value)
  const role = next[roleId] ?? createRoleAuthDraft()
  if (change.type === 'menu') {
    role.home = change.home
    role.menuIds = [...change.menuIds]
  } else role.buttonIds = [...change.buttonIds]
  next[roleId] = role
  return next
}

export function isCurrentRoleAuthResponse(
  active: { roleId: number; type: 'menu' | 'button'; requestId: number } | null,
  response: { roleId: number; type: 'menu' | 'button'; requestId: number },
): boolean {
  return (
    active !== null &&
    active.roleId === response.roleId &&
    active.type === response.type &&
    active.requestId === response.requestId
  )
}

export const roleSchema = z.object({
  roleName: z.string().trim().min(1),
  roleCode: z.string().trim().min(1),
  status: z.enum(['1', '2']),
  roleDesc: z.string().trim().default(''),
})

export type RoleRow = z.infer<typeof roleSchema> & { id: number }
export type RoleQuery = ReturnType<typeof buildRoleQuery> & { current: number; size: number }

export function matchesRole(
  role: Pick<RoleRow, 'roleName' | 'roleCode' | 'status'>,
  filters: ReturnType<typeof buildRoleQuery>,
) {
  return (
    role.roleName.toLowerCase().includes(filters.roleName?.toLowerCase() ?? '') &&
    role.roleCode.toLowerCase().includes(filters.roleCode?.toLowerCase() ?? '') &&
    (!filters.status || role.status === filters.status)
  )
}

export type AuthRequest = Parameters<typeof isCurrentRoleAuthResponse>[1]
export type AuthChange = Parameters<typeof saveRoleAuth>[2]
export type MenuNode = MenuLink & { label: string; en: string }
export type AuthData = AuthRequest &
  (
    | {
        type: 'menu'
        home: string
        menuIds: number[]
        nodes: MenuNode[]
        pages: { value: string; label: string; en: string }[]
      }
    | {
        type: 'button'
        buttonIds: number[]
        buttons: { id: number; code: string; label: string }[]
      }
  )

type Json<T> = { content: { 'application/json': T } }
type Result<T> = { responses: { 200: Json<T>; 500: Json<{ message: string }> } }
type RoleList = { current: number; size: number; records: RoleRow[]; total: number }

declare module '@/sdk/schema' {
  interface paths {
    '/api/v1/roles': {
      get: { parameters: { query: RoleQuery & { mock500?: number } } } & Result<RoleList>
      post: { requestBody: Json<Omit<RoleRow, 'id'>> } & Result<RoleRow>
      put: { requestBody: Json<RoleRow> } & Result<RoleRow>
      delete: { requestBody: Json<{ ids: number[] }> } & Result<{ deletedCount: number }>
    }
    '/api/v1/roles/permissions': {
      get: { parameters: { query: AuthRequest } } & Result<AuthData>
      put: { requestBody: Json<AuthRequest & AuthChange> } & Result<AuthRequest>
    }
  }
}
