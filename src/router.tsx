import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  Outlet,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
  useLocation,
} from '@tanstack/react-router'
import type { Middleware } from 'openapi-fetch'
import { useMemo } from 'react'
import { z } from 'zod'
import { AboutPage } from '@/features/about/page'
import { CopyPage } from '@/features/copy/page'
import { rootPath, serviceError } from '@/features/error/constants'
import { NotFoundPage } from '@/features/error/not-found'
import { ErrorPage } from '@/features/error/page'
import { ServiceErrorPage } from '@/features/error/service-error'
import { AdminPage } from '@/features/function/admin-page'
import {
  canAccessPath,
  canSwitchRole,
  filterAuthorizedMenus,
  filterAuthorizedTabs,
  type Role,
} from '@/features/function/logic'
import { FunctionRequestPage, MenuCategoryPage, ToggleAuthPage } from '@/features/function/page'
import { SuperPage } from '@/features/function/super-page'
import { HomePage } from '@/features/home/page'
import { ProfilePage } from '@/features/home/profile'
import {
  applicationMenus as baseMenus,
  filterMenuByRoles,
  resolveMenuPath,
  resolveNavigation,
  routePath,
} from '@/features/layout/logic'
import { AppLayout } from '@/features/layout/page'
import {
  clearSession,
  demoAccounts,
  loginViews,
  passwordPath,
  protectedPaths,
  resolveLoginRedirect,
  roleCodes,
  useLoginStore,
} from '@/features/login/logic'
import { LoginShell, LoginEntry, Logout, roleLabels } from '@/features/login/page'
import { MenuPage } from '@/features/manage/menu/page'
import { ManagePage } from '@/features/manage/page'
import { RolePage } from '@/features/manage/role/page'
import { fetchClient, useAuthStore } from '@/sdk'

const rootRoute = createRootRoute({ component: Outlet })
const pluginPath = '/plugin'
const barcodePath = '/plugin/barcode'
const copyPath = '/plugin/copy'
const functionPath = '/function'
const requestPath = '/function/request'
const toggleAuthPath = '/function/toggle-auth'
const superPagePath = '/function/super-page'
const adminPagePath = '/function/admin-page'
// These reference menu categories participate in the authorization demo.
// Their individual examples will be registered by the corresponding features.
const menuCategories = [
  { key: 'alova', path: '/alova', zh: 'alova示例', en: 'Alova examples' },
  { key: 'pro-naive', path: '/pro-naive', zh: 'Pro Naive UI 示例', en: 'Pro Naive UI examples' },
  { key: 'multi-menu', path: '/multi-menu', zh: '多级菜单', en: 'Multi-level menu' },
] as const

function applicationMenus(english: boolean) {
  const menus = baseMenus(english).map((menu) => {
    if (menu.key !== 'exception') return menu
    const children = menu.children ?? []
    if (children.some((item) => item.path === serviceError.examplePath)) return menu
    const example = {
      key: 'exception_500',
      path: serviceError.examplePath,
      label: serviceError.code,
    }
    return { ...menu, children: [...children, example] }
  })
  return [
    ...menus,
    {
      key: 'function',
      path: functionPath,
      label: english ? 'System functions' : '系统功能',
      children: [
        {
          key: 'function_toggle-auth',
          path: toggleAuthPath,
          label: english ? 'Toggle auth' : '切换权限',
        },
        {
          key: 'function_super-page',
          path: superPagePath,
          label: english ? 'Super admin visible' : '超级管理员可见',
          roles: ['R_SUPER'],
        },
        {
          key: 'function_admin-page',
          path: adminPagePath,
          label: english ? 'Admin visible' : '管理员可见',
          roles: ['R_SUPER', 'R_ADMIN'],
        },
        {
          key: 'function_request',
          path: requestPath,
          label: english ? 'Request errors' : '请求异常',
        },
      ],
    },
    {
      key: 'plugin',
      path: pluginPath,
      label: english ? 'Plugins' : '插件示例',
      children: [
        { key: 'plugin_barcode', path: barcodePath, label: english ? 'Barcode' : '条形码' },
        { key: 'plugin_copy', path: copyPath, label: english ? 'Clipboard' : '剪贴板' },
      ],
    },
    ...menuCategories.map(({ key, path, zh, en }) => ({
      key,
      path,
      label: english ? en : zh,
    })),
  ]
}

type Profile = ReturnType<typeof useLoginStore.getState>['profile']

function profileRoles(profile: Profile) {
  return profile ? (profile.roles ?? [roleCodes[profile.role]]) : []
}

function profileRole(profile: Profile): Role | null {
  return profile ? roleCodes[profile.role] : null
}

function authorizedMenus(english: boolean, role: Role | null) {
  if (!role) return []
  return filterAuthorizedMenus(filterMenuByRoles(applicationMenus(english), [role]), role)
}

const userCenterPath = '/user-center'

function accountPages(english: boolean) {
  return [
    { key: 'profile', path: protectedPaths.profile, label: english ? 'Profile' : '个人资料' },
    { key: 'user-center', path: userCenterPath, label: english ? 'User center' : '个人中心' },
  ]
}

function navigation(pathname: string) {
  const { profile } = useLoginStore.getState()
  const role = profileRole(profile)
  const authenticated = Boolean(useAuthStore.getState().token?.trim() && role)
  const result = resolveNavigation({
    pathname,
    authenticated,
    roles: role ? [role] : [],
    menus: [...authorizedMenus(false, role), ...accountPages(false)],
  })
  // A registered menu hidden by authorization is forbidden; an unknown path is missing.
  if (
    authenticated &&
    result.type === 'redirect' &&
    result.to === '/404' &&
    resolveMenuPath(applicationMenus(false), pathname).length
  ) {
    return { type: 'redirect', to: '/403' } as const
  }
  return result
}

const aboutPath = '/about'

function shellDestination(value?: string) {
  if (value && [aboutPath, userCenterPath].includes(routePath(value)) && !value.includes('\\')) {
    return value
  }
}

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    const destination = shellDestination(search.redirect)
    if (navigation('/login').type === 'redirect') {
      throw redirect({
        href: destination ?? (search.redirect ? resolveLoginRedirect(search.redirect) : rootPath),
        replace: true,
      })
    }
    return { destination, previousUserId: useLoginStore.getState().previousUserId }
  },
  component: LoginShell,
})

const loginIndexRoute = createRoute({
  getParentRoute: () => loginRoute,
  path: '/',
  beforeLoad: ({ search }) => {
    throw redirect({ to: passwordPath, search, replace: true })
  },
})

const loginRoutes = Object.values(loginViews).map((view) =>
  createRoute({
    getParentRoute: () => loginRoute,
    path: view.path,
    component: () => <LoginEntry view={view} />,
  }),
)

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: rootPath,
  beforeLoad: ({ location }) => {
    throw redirect({
      to: protectedPaths.home,
      search: location.search,
      hash: location.hash,
      replace: true,
    })
  },
})

function useIdentity() {
  const { profile, english, tabs, dark } = useLoginStore()
  const roles = profileRoles(profile)
  const role = profileRole(profile)
  const menus = useMemo(() => authorizedMenus(english, role), [english, role])
  return { profile, english, roles, role, tabs: filterAuthorizedTabs(tabs, role), dark, menus }
}

const layoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_app',
  beforeLoad: ({ location, preload }) => {
    const result = navigation(location.href)
    if (result.type === 'redirect') {
      if (result.to === '/login') {
        throw redirect({
          to: passwordPath,
          search: { redirect: result.redirect ?? location.href },
          replace: true,
        })
      }
      throw redirect({ to: result.to, replace: true })
    }
    if (result.type === 'external') {
      if (!preload) window.open(result.href, '_blank', 'noopener,noreferrer')
      const previous = router.state.resolvedLocation
      if (previous && navigation(previous.pathname).type === 'allow') {
        throw redirect({
          to: previous.pathname,
          search: previous.search,
          hash: previous.hash,
          replace: true,
        })
      }
      throw redirect({ to: '/home', replace: true })
    }
  },
  component: function Shell() {
    const { profile, english, menus, tabs, dark } = useIdentity()
    if (!profile) return null
    return (
      <AppLayout
        key={JSON.stringify([profile.userId, profile.role])}
        menus={menus}
        accountPages={accountPages(english)}
        username={profile.username}
        english={english}
        dark={dark}
        toggleTheme={() => useLoginStore.setState({ dark: !dark })}
        toggleLanguage={() => useLoginStore.setState({ english: !english })}
        tabs={tabs}
        logout={<Logout />}
      >
        <Outlet />
      </AppLayout>
    )
  },
})

function rememberTab({ pathname }: { pathname: string }) {
  const path = routePath(pathname)
  const { tabs, profile } = useLoginStore.getState()
  const role = profileRole(profile)
  if (!canAccessPath(path, role)) return
  const authorizedTabs = filterAuthorizedTabs(tabs, role)
  if (!authorizedTabs.includes(path)) authorizedTabs.push(path)
  if (authorizedTabs.length !== tabs.length || !tabs.includes(path)) {
    useLoginStore.setState({ tabs: authorizedTabs })
  }
}

const homeRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: protectedPaths.home,
  beforeLoad: ({ preload }) => {
    // Login falls back to home for paths outside C01. Resume only for the same account.
    if (preload) return
    const login = router.state.matches.find((match) => match.routeId === loginRoute.id)
    const context = login?.context
    if (
      context?.destination &&
      context.previousUserId === useLoginStore.getState().profile?.userId
    ) {
      throw redirect({ href: context.destination, replace: true })
    }
  },
  onEnter: rememberTab,
  component: function Home() {
    const { profile, english, roles } = useIdentity()
    if (!profile) return null
    const role = roleLabels[profile.role]
    return (
      <HomePage
        userName={profile.username}
        roles={roles}
        role={english ? role.en : role.zh}
        english={english}
      />
    )
  },
})

const aboutRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: aboutPath,
  onEnter: rememberTab,
  component: function About() {
    const english = useLoginStore((state) => state.english)
    return <AboutPage english={english} />
  },
})

function Profile() {
  const { profile, english } = useLoginStore()
  if (!profile) return null
  return (
    <ProfilePage
      userId={profile.userId}
      userName={profile.username}
      roles={profile.roles ?? [roleCodes[profile.role]]}
      english={english}
    />
  )
}

const pluginRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: pluginPath,
  beforeLoad: ({ location }) => {
    throw redirect({ to: barcodePath, search: location.search, hash: location.hash, replace: true })
  },
})

const barcodeRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: barcodePath,
  onEnter: rememberTab,
  component: lazyRouteComponent(() => import('@/features/barcode/page'), 'BarcodePage'),
})

const copyRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: copyPath,
  onEnter: rememberTab,
  component: CopyPage,
})

// This middleware runs after the SDK's default auth middleware and before the
// mock transport. Only the switch profile request supplies the temporary header.
const switchAuthorization = 'X-Switch-Authorization'
const switchRequests = new WeakSet<Request>()
const requestIdentities = new WeakMap<Request, { profile: Profile; token: string | null }>()
const identityMiddleware: Middleware = {
  onRequest({ request, schemaPath }) {
    const { profile } = useLoginStore.getState()
    const { token } = useAuthStore.getState()
    const authorization = request.headers.get(switchAuthorization)
    // Login and profile probes belong to a candidate account, not the active session.
    if (schemaPath === '/api/v1/auth/login' || authorization) switchRequests.add(request)
    if (schemaPath === '/api/v1/auth/me' && authorization) {
      request.headers.set('Authorization', authorization)
      request.headers.delete(switchAuthorization)
    }
    // Auth endpoints may use a new bearer token while validating a candidate account.
    if (
      schemaPath !== '/api/v1/auth/login' &&
      schemaPath !== '/api/v1/auth/me' &&
      request.headers.get('Authorization') !== (token ? `Bearer ${token}` : null)
    ) {
      throw new Error('The request belongs to a previous session.')
    }
    requestIdentities.set(request, { profile, token })
  },
  onResponse({ request, response }) {
    const identity = requestIdentities.get(request)
    const { token } = useAuthStore.getState()
    if (identity?.profile !== useLoginStore.getState().profile || identity?.token !== token) {
      throw new Error('The request belongs to a previous session.')
    }
    // Expire only the session matched above, before the next middleware awaits.
    // The SDK still handles its usual response notification and telemetry.
    // A failed candidate probe must never expire the account that is still active.
    if (response.status === 401 && token && !switchRequests.has(request)) {
      useAuthStore.getState().clearSession()
    }
  },
}
fetchClient.use(identityMiddleware)
import.meta.hot?.dispose(() => fetchClient.eject(identityMiddleware))

const switchRequestMiddleware: Middleware = {
  onResponse({ response }) {
    // An unsuccessful attempted login must not expire the currently active account.
    if (!response.ok) throw new Error('Account switch failed.')
  },
}

const switchProfileSchema = z.object({
  userId: z.string().trim().min(1),
  username: z.string().trim().min(1),
  role: z.enum(['super-admin', 'admin', 'user']),
  roles: z.array(z.string().min(1)).min(1).optional(),
  permissions: z.array(z.enum(['order:read', 'order:write', 'order:delete', 'admin:all'])),
})

async function switchAccount(target: Role, queryClient: QueryClient, isCurrent: () => boolean) {
  const originalProfile = useLoginStore.getState().profile
  const originalToken = useAuthStore.getState().token
  const account = demoAccounts.find(({ role }) => roleCodes[role] === target)
  if (!account || !originalToken || !canSwitchRole(profileRole(originalProfile), target, false))
    return

  const stillActive = () =>
    isCurrent() &&
    useLoginStore.getState().profile === originalProfile &&
    useAuthStore.getState().token === originalToken

  const loginResult = await fetchClient.POST('/api/v1/auth/login', {
    body: { username: account.username, password: account.password },
    middleware: [switchRequestMiddleware],
  })
  if (!stillActive()) return
  if (!loginResult.response.ok) throw new Error('Account switch failed.')
  const token = z.string().trim().min(1).parse(loginResult.data?.token)
  const profileResult = await fetchClient.GET('/api/v1/auth/me', {
    headers: { [switchAuthorization]: `Bearer ${token}` },
    middleware: [switchRequestMiddleware],
  })
  if (!stillActive()) return
  if (!profileResult.response.ok) throw new Error('Account switch failed.')
  const profile = switchProfileSchema.parse(profileResult.data)
  if (profileRole(profile) !== target) throw new Error('The account has an unexpected role.')

  await queryClient.cancelQueries()
  if (!stillActive()) return
  // The mock transport can return directly from request middleware. Clear the old
  // query instances as well, so late results cannot populate the new shell's cache.
  queryClient.clear()
  router.clearCache()
  // Keep the previous storage mode and publish the validated identity together
  // with a new tab set. Never reuse a login redirect during an account switch.
  useAuthStore.getState().setSession(token, profile.permissions)
  useLoginStore.setState((state) => ({
    profile,
    previousUserId: profile.userId,
    username: state.username ? profile.username : '',
    tabs: [protectedPaths.home, toggleAuthPath],
  }))
  await router.navigate({ to: toggleAuthPath, replace: true })
  if (
    !isCurrent() ||
    useLoginStore.getState().profile !== profile ||
    useAuthStore.getState().token !== token
  ) {
    return
  }
  await router.invalidate()
  router.clearCache()
}

const functionRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: functionPath,
  beforeLoad: ({ location }) => {
    throw redirect({
      to: toggleAuthPath,
      search: location.search,
      hash: location.hash,
      replace: true,
    })
  },
})

const requestRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: requestPath,
  onEnter: rememberTab,
  component: function RequestDemo() {
    const userId = useLoginStore((state) => state.profile?.userId)
    const search = useLocation({ select: (location) => location.searchStr })
    // main.tsx observes session removal and owns cache cleanup and the login redirect.
    return (
      <FunctionRequestPage
        key={JSON.stringify([userId, search])}
        search={search}
        onLogout={clearSession}
      />
    )
  },
})

const toggleAuthRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: toggleAuthPath,
  onEnter: rememberTab,
  component: function ToggleAuth() {
    const { role, profile, english } = useIdentity()
    const queryClient = useQueryClient()
    if (!role || !profile) return null
    return (
      <ToggleAuthPage
        role={role}
        username={profile.username}
        english={english}
        switchAccount={(target, isCurrent) => switchAccount(target, queryClient, isCurrent)}
      />
    )
  },
})

const superPageRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: superPagePath,
  onEnter: rememberTab,
  component: function Super() {
    const { role, english } = useIdentity()
    return canAccessPath(superPagePath, role) ? <SuperPage english={english} /> : null
  },
})

const adminPageRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: adminPagePath,
  onEnter: rememberTab,
  component: function Admin() {
    const { role, english } = useIdentity()
    return canAccessPath(adminPagePath, role) ? <AdminPage english={english} /> : null
  },
})

const menuCategoryRoutes = menuCategories.map(({ path, zh, en }) =>
  createRoute({
    getParentRoute: () => layoutRoute,
    path,
    onEnter: rememberTab,
    component: function Category() {
      const english = useLoginStore((state) => state.english)
      return <MenuCategoryPage title={english ? en : zh} english={english} />
    },
  }),
)

const profileRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: protectedPaths.profile,
  onEnter: rememberTab,
  component: Profile,
})

const userCenterRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: userCenterPath,
  onEnter: rememberTab,
  component: Profile,
})

const manageRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: '/manage',
  beforeLoad: ({ location }) => {
    const menus = authorizedMenus(false, profileRole(useLoginStore.getState().profile))
    const firstChild = resolveMenuPath(menus, location.pathname).at(-1)?.children?.[0]
    throw redirect({
      to: firstChild?.path ?? '/403',
      search: location.search,
      hash: location.hash,
      replace: true,
    })
  },
})

const manageRoutes = (['user', 'role', 'menu'] as const).map((section) =>
  createRoute({
    getParentRoute: () => layoutRoute,
    path: `/manage/${section}` as const,
    onEnter: rememberTab,
    component: function Management() {
      const { menus, english, profile, roles } = useIdentity()
      const path = `/manage/${section}`
      const item = resolveMenuPath(menus, path).at(-1)
      if (!item || !profile) return null
      const identityKey = JSON.stringify([profile.userId, roles])
      if (section === 'menu') {
        return <MenuPage key={identityKey} identityKey={identityKey} english={english} />
      }
      if (section === 'role') {
        return <RolePage key={identityKey} identityKey={identityKey} english={english} />
      }
      const accounts = demoAccounts.map(({ username, role }) => ({
        username,
        code: roleCodes[role],
        name: roleLabels[role][english ? 'en' : 'zh'],
      }))
      const links = menus
        .flatMap((menu) => [menu, ...(menu.children ?? [])])
        .map(({ label, path, meta }) => ({ label, path: meta?.href ?? path }))
      return (
        <ManagePage
          identityKey={identityKey}
          section={section}
          title={item.label}
          english={english}
          accounts={accounts}
          links={links}
        />
      )
    },
  }),
)

function ForbiddenView() {
  const english = useLoginStore((state) => state.english)
  return <ErrorPage code={403} english={english} />
}

const forbiddenRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/403',
  component: ForbiddenView,
})

const exceptionRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: '/exception',
  beforeLoad: () => {
    throw redirect({ to: '/exception/403', replace: true })
  },
})

const exception403Route = createRoute({
  getParentRoute: () => layoutRoute,
  path: '/exception/403',
  onEnter: rememberTab,
  component: ForbiddenView,
})

function NotFoundView() {
  const { english, dark } = useLoginStore()
  return <NotFoundPage english={english} dark={dark} />
}

const exception404Route = createRoute({
  getParentRoute: () => layoutRoute,
  path: '/exception/404',
  // AppLayout includes the current path in its tabs. Don't persist a missing page.
  component: NotFoundView,
})

const notFoundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/404',
  component: NotFoundView,
})

function ServiceErrorView() {
  const { english, dark } = useLoginStore()
  return <ServiceErrorPage english={english} dark={dark} />
}

const serviceErrorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: serviceError.path,
  component: ServiceErrorView,
})

const exception500Route = createRoute({
  getParentRoute: () => layoutRoute,
  path: serviceError.examplePath,
  onEnter: rememberTab,
  component: ServiceErrorView,
})

const externalRoute = createRoute({ getParentRoute: () => layoutRoute, path: '/external' })
const unknownRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '$',
  beforeLoad: () => {
    // main.tsx awaits restoreSession before mounting this complete route tree.
    // Only a previously committed shell match indicates in-app navigation.
    const inShell = router.state.matches.some((match) => match.routeId === layoutRoute.id)
    throw redirect({ to: inShell ? '/exception/404' : '/404', replace: true })
  },
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  forbiddenRoute,
  notFoundRoute,
  serviceErrorRoute,
  layoutRoute.addChildren([
    homeRoute,
    aboutRoute,
    pluginRoute,
    barcodeRoute,
    copyRoute,
    functionRoute,
    requestRoute,
    toggleAuthRoute,
    superPageRoute,
    adminPageRoute,
    ...menuCategoryRoutes,
    profileRoute,
    userCenterRoute,
    manageRoute,
    ...manageRoutes,
    exceptionRoute,
    exception403Route,
    exception404Route,
    exception500Route,
    externalRoute,
  ]),
  loginRoute.addChildren([loginIndexRoute, ...loginRoutes]),
  unknownRoute,
])

export const router = createRouter({
  routeTree,
  history: import.meta.env.MODE === 'pages' ? createHashHistory() : undefined,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
