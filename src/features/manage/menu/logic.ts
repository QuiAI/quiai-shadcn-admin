import { z } from 'zod'

const kind = z.enum(['1', '2'])
const menuSchema = z.object({
  parentId: z.number().int().nonnegative(),
  menuType: kind,
  menuName: z.string().trim().min(1),
  routeName: z.string().trim().min(1),
  routePath: z.string().min(1),
  component: z.string().nullable(),
  i18nKey: z.string().nullable(),
  order: z.number().int(),
  iconType: kind,
  icon: z.string(),
  status: kind,
  keepAlive: z.boolean(),
  constant: z.boolean(),
  href: z.string().nullable(),
  hideInMenu: z.boolean(),
  activeMenu: z.string().nullable(),
  multiTab: z.boolean(),
  fixedIndexInTab: z.number().int().nullable(),
  routeParams: z.array(z.object({ key: z.string(), value: z.string() })),
  buttons: z.array(z.object({ code: z.string(), desc: z.string() })),
})

export const menuPayloadSchema = menuSchema.extend({ id: z.number().int().positive().optional() })
export type MenuPayload = z.infer<typeof menuPayloadSchema>
export type MenuRecord = MenuPayload & { id: number }
export type MenuTreeNode = MenuRecord & { children: MenuTreeNode[] }
export type MenuForm = Omit<MenuPayload, 'component' | 'id'> & {
  layout: 'base' | 'blank' | null
  page: string | null
  pathParam: string
}

export function buildMenuTree(menus: readonly MenuRecord[]): MenuTreeNode[] {
  const nodes = new Map<number, MenuTreeNode>()
  for (const menu of menus) nodes.set(menu.id, { ...menu, children: [] })
  const roots: MenuTreeNode[] = []
  for (const node of [...nodes.values()].sort((a, b) => a.order - b.order || a.id - b.id)) {
    const parent = nodes.get(node.parentId)
    if (parent && parent !== node && parent.menuType === '1') parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

export function createMenuForm(parentId?: number): MenuForm {
  return {
    parentId: parentId ?? 0,
    menuType: '1',
    menuName: '',
    routeName: '',
    routePath: '',
    pathParam: '',
    layout: parentId ? null : 'base',
    page: null,
    i18nKey: '',
    order: 0,
    iconType: '1',
    icon: '',
    status: '1',
    keepAlive: false,
    constant: false,
    href: null,
    hideInMenu: false,
    activeMenu: null,
    multiTab: false,
    fixedIndexInTab: null,
    routeParams: [],
    buttons: [],
  }
}

export function resolveMenuFields(input: {
  parentId: number
  menuType: '1' | '2'
  hideInMenu: boolean
  isEdit: boolean
}): {
  showLayout: boolean
  showPage: boolean
  showActiveMenu: boolean
  disableMenuType: boolean
  canAddChild: boolean
} {
  return {
    showLayout: input.parentId === 0,
    showPage: input.menuType === '2',
    showActiveMenu: input.hideInMenu,
    disableMenuType: input.isEdit,
    canAddChild: input.menuType === '1',
  }
}

export function deriveMenuRoute(
  routeName: string,
  pathParam?: string,
): { routePath: string; i18nKey: string } {
  const name = routeName.trim()
  if (!name) return { routePath: '', i18nKey: '' }
  const param = pathParam?.trim().replace(/^\/?:/, '')
  return {
    routePath: '/' + name.replaceAll('_', '/') + (param ? '/:' + param : ''),
    i18nKey: 'route.' + name,
  }
}

export function parseMenuRoute(routePath: string): { basePath: string; pathParam: string } {
  const start = routePath.indexOf('/:')
  return start < 0
    ? { basePath: routePath, pathParam: '' }
    : { basePath: routePath.slice(0, start), pathParam: routePath.slice(start + 2) }
}

export function composeMenuComponent(input: {
  parentId: number
  menuType: '1' | '2'
  layout: 'base' | 'blank' | null
  page: string | null
}): string | null {
  const parts = []
  if (input.parentId === 0 && input.layout) parts.push('layout.' + input.layout)
  if (input.menuType === '2' && input.page) parts.push('view.' + input.page)
  return parts.join('$') || null
}

export function parseMenuComponent(component: string | null): {
  layout: 'base' | 'blank' | null
  page: string | null
} {
  const parts = component?.split('$') ?? []
  const layout = parts.find((part) => part.startsWith('layout.'))?.slice(7)
  return {
    layout: layout === 'base' || layout === 'blank' ? layout : null,
    page: parts.find((part) => part.startsWith('view.'))?.slice(5) || null,
  }
}

export function resolvePageOptions(pages: readonly string[], routeName: string): string[] {
  const result = new Set(pages)
  const name = routeName.trim()
  return name && !result.has(name) ? [name, ...result] : [...result]
}

export function validateMenuForm(
  form: MenuForm,
  original?: MenuRecord,
): Partial<Record<keyof MenuForm, string>> {
  const errors: Partial<Record<keyof MenuForm, string>> = {}
  if (original && form.menuType !== original.menuType) errors.menuType = '编辑时不可修改菜单类型'
  if (!form.menuName.trim()) errors.menuName = '请输入菜单名称'
  if (!form.routeName.trim()) errors.routeName = '请输入路由名称'
  else if (!/^[a-zA-Z0-9-]+(?:_[a-zA-Z0-9-]+)*$/.test(form.routeName.trim())) {
    errors.routeName = '请使用字母、数字或短横线，层级间用单个下划线分隔'
  }
  const base = deriveMenuRoute(form.routeName).routePath
  const full = deriveMenuRoute(form.routeName, form.pathParam).routePath
  if (!form.routePath?.trim()) errors.routePath = '请输入路由名称以生成路径'
  else if (form.routePath !== base && form.routePath !== full)
    errors.routePath = '路由路径与名称不匹配'
  if (form.pathParam?.trim() && !/^(?:\/?:)?[a-zA-Z_]\w*\??$/.test(form.pathParam.trim()))
    errors.pathParam = '请输入有效路径参数，如 id'
  if (!kind.safeParse(form.status).success) errors.status = '请选择菜单状态'
  if (!Number.isInteger(form.order)) errors.order = '排序必须为整数'
  if (form.fixedIndexInTab !== null && !Number.isInteger(form.fixedIndexInTab))
    errors.fixedIndexInTab = '固定序号必须为整数'
  return errors
}

function copyRows<T extends object>(rows: T[] | null | undefined) {
  return (rows ?? []).map((row) => ({ ...row }))
}

export function restoreMenuForm(menu: MenuRecord): MenuForm {
  const { pathParam } = parseMenuRoute(menu.routePath)
  // Only persisted menu fields belong in a draft. Tree children and the row id stay outside it.
  const {
    id: _id,
    component,
    query: legacyQuery,
    children: _children,
    ...values
  }: MenuRecord & {
    children?: MenuTreeNode[]
    query?: MenuRecord['routeParams']
  } = menu
  return {
    ...createMenuForm(menu.parentId),
    ...values,
    ...parseMenuComponent(component),
    pathParam,
    routeParams: copyRows(menu.routeParams ?? legacyQuery),
    buttons: copyRows(menu.buttons),
  }
}

export function buildMenuPayload(form: MenuForm, original?: MenuRecord): MenuPayload {
  const { layout, page, pathParam, ...values } = form
  const menuType = original?.menuType ?? form.menuType
  const parentId = original?.parentId ?? form.parentId
  const routeName = form.routeName.trim()
  const derived = deriveMenuRoute(routeName, pathParam)
  return {
    ...values,
    ...(original ? { id: original.id } : {}),
    menuType,
    parentId,
    menuName: form.menuName.trim(),
    routeName,
    routePath: derived.routePath,
    i18nKey: form.i18nKey?.trim() || derived.i18nKey,
    component: composeMenuComponent({ layout, page, parentId, menuType }),
    activeMenu: form.hideInMenu ? form.activeMenu : null,
    routeParams: copyRows(form.routeParams),
    buttons: copyRows(form.buttons),
  }
}

type Json<T> = { content: { 'application/json': T } }
type Result<T> = { responses: { 200: Json<T>; 500: Json<{ message: string }> } }

declare module '@/sdk/schema' {
  interface paths {
    '/api/v1/menus': {
      get: { parameters: { query: { mock500?: number; empty?: number } } } & Result<{
        records: MenuRecord[]
        pages: string[]
      }>
      post: { requestBody: Json<MenuPayload> } & Result<MenuRecord>
      put: { requestBody: Json<MenuRecord> } & Result<MenuRecord>
      delete: { requestBody: Json<{ ids: number[] }> } & Result<{ deletedCount: number }>
    }
  }
}

export function visibleMenuRows(roots: MenuTreeNode[], expanded: ReadonlySet<number>) {
  const rows: { node: MenuTreeNode; depth: number }[] = []
  function visit(nodes: MenuTreeNode[], depth: number) {
    for (const node of nodes) {
      rows.push({ node, depth })
      if (expanded.has(node.id)) visit(node.children, depth + 1)
    }
  }
  visit(roots, 0)
  return rows
}

export function toggleMenuBranch(expanded: ReadonlySet<number>, node: MenuTreeNode) {
  const next = new Set(expanded)
  if (!next.has(node.id)) next.add(node.id)
  else {
    for (const { node: child } of visibleMenuRows([node], expanded)) next.delete(child.id)
  }
  return next
}
