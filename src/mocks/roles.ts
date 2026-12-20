import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import {
  createRoleAuthDraft,
  matchesRole,
  roleSchema,
  saveRoleAuth,
  type AuthData,
  type MenuNode,
  type RoleRow,
} from '@/features/manage/role/logic'

const seeds = [
  ['超级管理员', 'R_SUPER', '系统全部管理权限'],
  ['管理员', 'R_ADMIN', '负责日常业务管理与用户维护'],
  ['普通用户', 'R_USER', '查看个人资料与基础信息'],
  ['访客', 'R_GUEST', '仅可浏览公开内容'],
  ['运营专员', 'R_OPERATOR', '维护业务数据'],
  ['审计员', 'R_AUDITOR', '查看操作日志与审计报告'],
  ['财务主管', 'R_FINANCE', '财务审批'],
  ['内容编辑', 'R_EDITOR', '编辑并发布内容'],
  ['客服专员', 'R_SUPPORT', '处理用户反馈'],
  ['数据分析师', 'R_ANALYST', '查看统计报表'],
  ['项目经理', 'R_MANAGER', '分配项目资源'],
  ['采购专员', 'R_BUYER', '维护采购订单'],
  ['仓库主管', 'R_WAREHOUSE', '管理库存'],
  ['产品经理', 'R_PRODUCT', '维护产品目录'],
  ['人事专员', 'R_HR', '维护人员信息'],
  ['销售主管', 'R_SALES', '维护销售渠道'],
  ['设计师', 'R_DESIGN', '管理设计资源'],
  ['研发工程师', 'R_DEV', '管理开发任务'],
  ['测试工程师', 'R_QA', '管理质量报告'],
  ['运维工程师', 'R_OPS', '查看运行状态'],
  ['合作伙伴', 'R_PARTNER', '查看合作项目'],
] as const

let roles: RoleRow[] = seeds.map(([roleName, roleCode, roleDesc], index) => ({
  id: index + 1,
  roleName,
  roleCode,
  roleDesc,
  status: index % 4 === 3 ? '2' : '1',
}))
let nextId = roles.length + 1
let grants: ReturnType<typeof saveRoleAuth> = {}

const pages = [
  { value: 'home', label: '首页', en: 'Home' },
  { value: 'manage_user', label: '用户管理', en: 'Users' },
  { value: 'manage_role', label: '角色管理', en: 'Roles' },
  { value: 'manage_menu', label: '菜单管理', en: 'Menus' },
  { value: 'about', label: '关于', en: 'About' },
]

const nodes: MenuNode[] = [
  { id: 1, parentId: null, label: '系统管理', en: 'Management' },
  { id: 2, parentId: 1, label: '用户管理', en: 'Users' },
  { id: 3, parentId: 1, label: '角色管理', en: 'Roles' },
  { id: 4, parentId: 1, label: '菜单管理', en: 'Menus' },
  { id: 5, parentId: null, label: '首页', en: 'Home' },
  { id: 6, parentId: null, label: '个人中心', en: 'Account' },
  { id: 7, parentId: 6, label: '个人资料', en: 'Profile' },
  { id: 8, parentId: 6, label: '消息通知', en: 'Notifications' },
  { id: 9, parentId: null, label: '项目管理', en: 'Projects' },
  { id: 10, parentId: 9, label: '项目列表', en: 'Project list' },
  { id: 11, parentId: 9, label: '任务看板', en: 'Task board' },
  { id: 12, parentId: 9, label: '项目资源', en: 'Resources' },
  { id: 13, parentId: null, label: '数据报表', en: 'Reports' },
  { id: 14, parentId: 13, label: '销售统计', en: 'Sales' },
  { id: 15, parentId: 13, label: '库存统计', en: 'Inventory' },
  { id: 16, parentId: null, label: '系统监控', en: 'Monitoring' },
  { id: 17, parentId: 16, label: '在线用户', en: 'Online users' },
  { id: 18, parentId: 16, label: '日志管理', en: 'Logs' },
  { id: 19, parentId: 18, label: '登录日志', en: 'Sign-in logs' },
  { id: 20, parentId: 18, label: '操作日志', en: 'Activity logs' },
  { id: 21, parentId: null, label: '关于', en: 'About' },
]
const buttons = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  code: 'code' + (i + 1),
  label: 'button' + (i + 1),
}))

const id = z.number().int().positive()
const editRole = roleSchema.extend({ id })
const deletion = z.object({ ids: z.array(id).min(1) })
const requestKeys = z.object({ roleId: id, requestId: id, type: z.enum(['menu', 'button']) })
const permission = z.discriminatedUnion('type', [
  requestKeys.extend({
    type: z.literal('menu'),
    home: z.string().refine((value) => pages.some((page) => page.value === value)),
    menuIds: z.array(id.refine((key) => nodes.some((node) => node.id === key))),
  }),
  requestKeys.extend({
    type: z.literal('button'),
    buttonIds: z.array(id.refine((key) => buttons.some((button) => button.id === key))),
  }),
])
const invalid = () => HttpResponse.json({ message: '角色数据无效' }, { status: 400 })
const missing = () => HttpResponse.json({ message: '角色不存在' }, { status: 404 })

export const roleHandlers = [
  http.get('/api/v1/roles', async ({ request }) => {
    const params = new URL(request.url).searchParams
    const current = Number(params.get('current') || 1)
    const size = Number(params.get('size') || 10)
    const roleName = params.get('roleName') ?? ''
    const roleCode = params.get('roleCode') ?? ''
    const status = params.get('status') || undefined
    if (status !== undefined && status !== '1' && status !== '2') return invalid()
    await delay(150)
    if (params.get('mock500') === '1') {
      return HttpResponse.json({ message: '加载角色列表失败' }, { status: 500 })
    }
    const matching = roles.filter((role) => matchesRole(role, { roleName, roleCode, status }))
    const records = matching.slice((current - 1) * size, current * size)
    return HttpResponse.json({ current, size, total: matching.length, records })
  }),
  http.post('/api/v1/roles', async ({ request }) => {
    const result = roleSchema.safeParse(await request.json())
    if (!result.success) return invalid()
    const row = { ...result.data, id: nextId++ }
    roles.unshift(row)
    return HttpResponse.json(row)
  }),
  http.put('/api/v1/roles', async ({ request }) => {
    const result = editRole.safeParse(await request.json())
    if (!result.success) return invalid()
    const index = roles.findIndex((role) => role.id === result.data.id)
    if (index < 0) return missing()
    roles[index] = result.data
    return HttpResponse.json(result.data)
  }),
  http.delete('/api/v1/roles', async ({ request }) => {
    const result = deletion.safeParse(await request.json())
    if (!result.success) return invalid()
    const before = roles.length
    const ids = new Set(result.data.ids)
    roles = roles.filter((role) => !ids.has(role.id))
    for (const key of ids) delete grants[key]
    return HttpResponse.json({ deletedCount: before - roles.length })
  }),
  http.get('/api/v1/roles/permissions', async ({ request }) => {
    const params = new URL(request.url).searchParams
    const result = requestKeys.safeParse({
      roleId: Number(params.get('roleId')),
      type: params.get('type'),
      requestId: Number(params.get('requestId')),
    })
    if (!result.success) return invalid()
    const { roleId, type, requestId } = result.data
    await delay(roleId % 2 ? 220 : 100)
    if (!roles.some((role) => role.id === roleId)) return missing()
    const { home, menuIds, buttonIds } = createRoleAuthDraft(grants[roleId])
    const data: AuthData =
      type === 'menu'
        ? { roleId, type, requestId, nodes, pages, home, menuIds }
        : { roleId, type, requestId, buttons, buttonIds }
    return HttpResponse.json(data)
  }),
  http.put('/api/v1/roles/permissions', async ({ request }) => {
    const result = permission.safeParse(await request.json())
    if (!result.success) return invalid()
    const { roleId, type, requestId } = result.data
    if (!roles.some((role) => role.id === roleId)) return missing()
    grants = saveRoleAuth(grants, roleId, result.data)
    return HttpResponse.json({ roleId, type, requestId })
  }),
]
