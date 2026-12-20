export const layoutModes = {
  vertical: ['左侧菜单模式', 'Sidebar'],
  'vertical-mix': ['左侧菜单混合模式', 'Dual sidebar'],
  'vertical-hybrid-header-first': ['左侧混合-顶部优先', 'Top + side rail'],
  horizontal: ['顶部菜单模式', 'Top menu'],
  'top-hybrid-sidebar-first': ['顶部混合-侧边优先', 'Side rail + top'],
  'top-hybrid-header-first': ['顶部混合-顶部优先', 'Top + sidebar'],
} as const

export type LayoutMode = keyof typeof layoutModes | 'horizontal-mix'
interface LayoutConfig {
  mode: keyof typeof layoutModes
  direction: 'horizontal' | 'vertical'
  showLogo: boolean
  showMenu: boolean
  showMenuToggler: boolean
  siderVisible: boolean
  siderLevel: 1 | 2
  paneLevel: 2 | 3 | null
  rail: boolean
  drawer: boolean
}

export function resolveLayout(
  mode: LayoutMode,
  hasChildren: boolean,
  mobile: boolean,
): LayoutConfig {
  const active = mobile ? 'vertical' : mode === 'horizontal-mix' ? 'top-hybrid-header-first' : mode
  const vertical = active === 'vertical'
  const dual = active === 'vertical-mix'
  const sideFirst = active === 'top-hybrid-sidebar-first'
  const compactChildren = active === 'vertical-hybrid-header-first'
  const treeChildren = active === 'top-hybrid-header-first'
  const horizontal = active === 'horizontal' || sideFirst || treeChildren
  const secondary = treeChildren || compactChildren
  return {
    mode: active,
    direction: horizontal ? 'horizontal' : 'vertical',
    showLogo: horizontal || (compactChildren && !hasChildren),
    showMenu: !vertical && !dual,
    showMenuToggler: !mobile && (vertical || (treeChildren && hasChildren)),
    siderVisible: !mobile && active !== 'horizontal' && (!secondary || hasChildren),
    siderLevel: secondary ? 2 : 1,
    paneLevel: dual ? 2 : compactChildren ? 3 : null,
    rail: dual || sideFirst || compactChildren,
    drawer: mobile,
  }
}

export function resolveScroll(
  direction: LayoutConfig['direction'],
  scrollMode: 'content' | 'wrapper',
  headerFixed: boolean,
) {
  return {
    scrollMode,
    headerFixed: headerFixed || (direction === 'horizontal' && scrollMode === 'wrapper'),
  }
}

interface SiderWidthInput {
  mode: LayoutMode
  collapsed: boolean
  mobile?: boolean
  hasChildren: boolean
  mixSiderFixed?: boolean
  hasChildLevelMenus?: boolean
  width?: number
  collapsedWidth?: number
  mixWidth?: number
  mixCollapsedWidth?: number
  mixChildMenuWidth?: number
}

export const childMenuWidth = 200

export function getSiderAndCollapsedWidth(input: SiderWidthInput): {
  siderWidth: number
  collapsedWidth: number
  reservedWidth: number
} {
  const layout = resolveLayout(input.mode, input.hasChildren, !!input.mobile)
  if (!layout.siderVisible) return { siderWidth: 0, collapsedWidth: 0, reservedWidth: 0 }

  // Only an adjacent, pinned pane occupies space. Header menus never add a column.
  const hasPane =
    (layout.paneLevel === 2 && input.hasChildren) ||
    (layout.paneLevel === 3 && input.hasChildLevelMenus)
  const extra = input.mixSiderFixed && hasPane ? (input.mixChildMenuWidth ?? childMenuWidth) : 0
  const siderWidth = (layout.rail ? (input.mixWidth ?? 90) : (input.width ?? 220)) + extra
  const collapsedWidth =
    (layout.rail ? (input.mixCollapsedWidth ?? 64) : (input.collapsedWidth ?? 64)) + extra
  return {
    siderWidth,
    collapsedWidth,
    reservedWidth: input.collapsed ? collapsedWidth : siderWidth,
  }
}

interface DesktopLayout {
  mode: LayoutMode
  collapsed: boolean
}

export interface LayoutState extends DesktopLayout {
  mobile: boolean
  drawerOpen: boolean
  backup: DesktopLayout | null
}

export function transitionBreakpoint(state: LayoutState, mobile: boolean): LayoutState {
  if (state.mobile === mobile) return state
  const { mode, collapsed } = state
  if (mobile) {
    return {
      ...state,
      backup: { mode, collapsed },
      mobile,
      mode: 'vertical',
      collapsed: true,
      drawerOpen: false,
    }
  }
  return { ...state, ...state.backup, mobile, backup: null, drawerOpen: false }
}

interface BreadcrumbItem {
  label: string
  path: string
}

export interface MenuItem extends BreadcrumbItem {
  key: string
  roles?: readonly string[]
  meta?: { href?: string }
  children?: readonly MenuItem[]
}

// Selecting a hybrid parent changes the visible menu, not the current route.
export function resolveMenuSelection(
  mode: LayoutMode,
  item: MenuItem,
  autoSelectFirstMenu = false,
) {
  const hybrid =
    mode === 'vertical-hybrid-header-first' ||
    mode === 'top-hybrid-sidebar-first' ||
    mode === 'top-hybrid-header-first'
  if (hybrid && item.children?.length) {
    return { parent: item.key, to: autoSelectFirstMenu ? item.children[0]?.path : undefined }
  }
  return { parent: undefined, to: item.path }
}

export function applicationMenus(english: boolean): MenuItem[] {
  return [
    { key: 'home', path: '/home', label: english ? 'Home' : '首页' },
    {
      key: 'manage',
      path: '/manage',
      label: english ? 'System' : '系统管理',
      roles: ['R_ADMIN'],
      children: [
        { key: 'user', path: '/manage/user', label: english ? 'Users' : '用户管理' },
        {
          key: 'role',
          path: '/manage/role',
          label: english ? 'Roles' : '角色管理',
          roles: ['R_SUPER'],
        },
        { key: 'menu', path: '/manage/menu', label: english ? 'Menus' : '菜单管理' },
      ],
    },
    {
      key: 'exception',
      path: '/exception',
      label: english ? 'Exception' : '异常页',
      children: [
        { key: 'exception_403', path: '/exception/403', label: '403' },
        { key: 'exception_404', path: '/exception/404', label: '404' },
      ],
    },
    {
      key: 'external',
      path: '/external',
      label: english ? 'Documentation' : '项目文档',
      meta: { href: 'https://docs.soybeanjs.cn/' },
    },
    { key: 'about', path: '/about', label: english ? 'About' : '关于' },
  ]
}

function canAccess(item: MenuItem, roles: readonly string[]) {
  return (
    !item.roles?.length ||
    roles.includes('R_SUPER') ||
    item.roles.some((role) => roles.includes(role))
  )
}

export function filterMenuByRoles(
  menus: readonly MenuItem[],
  roles: readonly string[],
): MenuItem[] {
  const result: MenuItem[] = []
  for (const menu of menus) {
    if (!canAccess(menu, roles)) continue
    if (!menu.children?.length) {
      result.push(menu)
      continue
    }
    const children = filterMenuByRoles(menu.children, roles)
    if (children.length) result.push({ ...menu, children })
  }
  return result
}

export function searchMenuRoutes(
  menus: ReturnType<typeof filterMenuByRoles>,
  keyword: string,
): Array<{ path: string; label: string; parentLabels: string[] }> {
  const normalize = (value: string) => value.replace(/\s+/g, '').toLowerCase()
  const query = normalize(keyword)
  if (!query) return []

  const matches: Array<{ path: string; label: string; parentLabels: string[] }> = []
  function visit(items: readonly MenuItem[], parentLabels: string[]) {
    for (const { path, label, children, meta } of items) {
      if (children?.length) {
        visit(children, [...parentLabels, label])
      } else if (!meta?.href && normalize(label).includes(query)) {
        matches.push({ path, label, parentLabels })
      }
    }
  }
  visit(menus, [])
  return matches
}

export function nextSearchIndex(
  currentIndex: number,
  resultCount: number,
  direction: 'up' | 'down',
): number {
  if (resultCount <= 0) return -1
  if (currentIndex < 0 || currentIndex >= resultCount)
    return direction === 'up' ? resultCount - 1 : 0
  return (currentIndex + (direction === 'up' ? -1 : 1) + resultCount) % resultCount
}

export function routePath(pathname: string) {
  return pathname.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'
}

export function resolveMenuPath(menus: readonly MenuItem[], pathname: string): MenuItem[] {
  const path = routePath(pathname)
  for (const menu of menus) {
    if (routePath(menu.path) === path) return [menu]
    if (!menu.children) continue
    const branch = resolveMenuPath(menu.children, path)
    if (branch.length) return [menu, ...branch]
  }
  return []
}

export function resolveBreadcrumbs(menus: readonly MenuItem[], pathname: string): BreadcrumbItem[] {
  return resolveMenuPath(menus, pathname)
    .filter((item, index, items) => item.label !== items[index + 1]?.label)
    .map(({ label, path }) => ({ label, path }))
}

interface NavigationInput {
  pathname: string
  authenticated: boolean
  roles: readonly string[]
  menus: readonly MenuItem[]
}

type NavigationResult =
  | { type: 'allow' }
  | { type: 'redirect'; to: '/' | '/home' | '/403' | '/404' | '/login'; redirect?: string }
  | { type: 'external'; href: string }

export function resolveNavigation(input: NavigationInput): NavigationResult {
  const { authenticated, menus, roles, pathname } = input
  const path = routePath(pathname)
  if (path === '/login') {
    return authenticated ? { type: 'redirect', to: '/' } : { type: 'allow' }
  }
  if (path === '/403') return { type: 'allow' }
  if (!authenticated) {
    const home = pathname === '/' || pathname === '/home'
    return { type: 'redirect', to: '/login', redirect: home ? undefined : pathname }
  }
  if (path === '/') return { type: 'redirect', to: '/home' }
  if (path === '/404') return { type: 'allow' }
  const branch = resolveMenuPath(menus, path)
  const target = branch.at(-1)
  if (!target) return { type: 'redirect', to: '/404' }
  if (
    !branch.every((item) => canAccess(item, roles)) ||
    (target.children?.length && !filterMenuByRoles(target.children, roles).length)
  ) {
    return { type: 'redirect', to: '/403' }
  }
  if (target.meta?.href) return { type: 'external', href: target.meta.href }
  return { type: 'allow' }
}
