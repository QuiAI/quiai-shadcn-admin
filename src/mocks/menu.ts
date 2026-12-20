import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import {
  buildMenuPayload,
  createMenuForm,
  deriveMenuRoute,
  menuPayloadSchema,
  restoreMenuForm,
  validateMenuForm,
  type MenuForm,
  type MenuRecord,
} from '@/features/manage/menu/logic'

const endpoint = '/api/v1/menus'

function seed(
  id: number,
  parentId: number,
  menuType: MenuForm['menuType'],
  menuName: string,
  routeName: string,
  icon: string,
  extra: Partial<MenuForm> = {},
): MenuRecord {
  const form = {
    ...createMenuForm(parentId),
    ...deriveMenuRoute(routeName),
    menuType,
    menuName,
    routeName,
    icon,
    order: id,
    page: menuType === '2' ? routeName : null,
    ...extra,
  }
  return { ...buildMenuPayload(form), id }
}

let records = [
  seed(1, 0, '1', '系统管理', 'manage', 'mdi:cog-outline'),
  seed(2, 1, '2', '用户管理', 'manage_user', 'mdi:account-group-outline', {
    keepAlive: true,
    buttons: [{ code: 'user:add', desc: '新增用户' }],
  }),
  seed(3, 1, '2', '角色管理', 'manage_role', 'mdi:shield-account-outline'),
  seed(4, 1, '2', '菜单管理', 'manage_menu', 'mdi:menu'),
  seed(5, 0, '2', '首页', 'home', 'home', { iconType: '2', fixedIndexInTab: 0, keepAlive: true }),
  seed(6, 0, '1', '个人中心', 'account', 'mdi:account-outline'),
  seed(7, 6, '2', '个人资料', 'account_profile', 'mdi:account-outline', { page: 'profile' }),
  seed(8, 6, '2', '消息通知', 'account_messages', 'mdi:bell-outline'),
  seed(9, 0, '1', '项目管理', 'project', 'mdi:folder-outline'),
  seed(10, 9, '2', '项目列表', 'project_list', 'mdi:format-list-bulleted'),
  seed(11, 9, '2', '项目详情', 'project_detail', 'mdi:file-outline', {
    pathParam: 'id',
    hideInMenu: true,
    activeMenu: 'project_list',
    multiTab: true,
    routeParams: [{ key: 'tab', value: 'overview' }],
  }),
  seed(12, 0, '1', '数据报表', 'report', 'mdi:chart-bar'),
  seed(13, 12, '2', '销售统计', 'report_sales', 'mdi:chart-bar'),
  seed(14, 0, '1', '系统监控', 'monitor', 'mdi:monitor'),
  seed(15, 14, '1', '日志管理', 'monitor_log', 'mdi:folder-outline'),
  seed(16, 15, '2', '登录日志', 'monitor_log_login', 'mdi:file-outline'),
  seed(17, 0, '1', '插件示例', 'plugin', 'mdi:puzzle-outline'),
  seed(18, 17, '2', '条形码', 'plugin_barcode', 'mdi:barcode'),
  seed(19, 17, '2', '剪贴板', 'plugin_copy', 'mdi:content-copy'),
  seed(20, 0, '2', '工作台', 'dashboard', 'dashboard', { iconType: '2' }),
  seed(21, 0, '2', '文档中心', 'docs', 'mdi:file-outline', { status: '2' }),
  seed(22, 0, '2', '关于', 'about', 'mdi:information-outline'),
  seed(23, 0, '2', '异常页面', 'exception', 'mdi:alert-circle-outline', {
    layout: 'blank',
    page: 'exception_404',
    hideInMenu: true,
  }),
]
let nextId = 24
const pages = [
  ...new Set(
    records.flatMap((row) => {
      const page = restoreMenuForm(row).page
      return page ? [page] : []
    }),
  ),
]
const invalid = () => HttpResponse.json({ message: '菜单数据无效' }, { status: 400 })
const deletion = z.object({ ids: z.array(z.number().int().positive()).min(1) })

async function save(request: Request, edit: boolean) {
  const parsed = menuPayloadSchema.safeParse(await request.json())
  if (!parsed.success) return invalid()
  const { id, ...values } = parsed.data
  const original = records.find((row) => row.id === id)
  if (
    edit &&
    (!original || original.menuType !== values.menuType || original.parentId !== values.parentId)
  )
    return invalid()
  if (
    values.parentId !== 0 &&
    !records.some((row) => row.id === values.parentId && row.menuType === '1')
  )
    return invalid()
  const row = { ...values, id: original?.id ?? nextId }
  if (Object.keys(validateMenuForm(restoreMenuForm(row), original)).length) return invalid()
  if (edit) records = records.map((item) => (item.id === id ? row : item))
  else {
    if (id !== undefined) return invalid()
    nextId++
    records.push(row)
  }
  return HttpResponse.json(row)
}

export const menuHandlers = [
  http.get(endpoint, async ({ request }) => {
    const params = new URL(request.url).searchParams
    await delay(120)
    if (params.get('mock500') === '1')
      return HttpResponse.json({ message: '加载菜单列表失败' }, { status: 500 })
    return HttpResponse.json({ records: params.get('empty') === '1' ? [] : records, pages })
  }),
  http.post(endpoint, ({ request }) => save(request, false)),
  http.put(endpoint, ({ request }) => save(request, true)),
  http.delete(endpoint, async ({ request }) => {
    const result = deletion.safeParse(await request.json())
    if (!result.success) return invalid()
    const ids = new Set(result.data.ids)
    // Deleting a directory also removes descendants, including collapsed branches.
    for (const id of ids) {
      for (const row of records) if (row.parentId === id) ids.add(row.id)
    }
    const before = records.length
    records = records.filter((row) => !ids.has(row.id))
    return HttpResponse.json({ deletedCount: before - records.length })
  }),
]
