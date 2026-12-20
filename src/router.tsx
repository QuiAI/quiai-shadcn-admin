import {
  Outlet,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router'
import { z } from 'zod'
import { HomePage } from '@/features/home/page'
import {
  loginViews,
  passwordPath,
  resolveLoginRedirect,
  roleCodes,
  useLoginStore,
} from '@/features/login/logic'
import { LoginShell, LoginEntry, Logout, roleLabels } from '@/features/login/page'
import { useAuthStore } from '@/sdk'

const rootRoute = createRootRoute({ component: Outlet })

function authenticated() {
  return Boolean(useAuthStore.getState().token?.trim() && useLoginStore.getState().profile)
}

function registeredDestination(value?: string): string {
  const target = resolveLoginRedirect(value)
  const path = new URL(target, 'https://localhost').pathname.replace(/\/$/, '') || '/'
  return Object.hasOwn(router.routesByPath, path) ? target : '/home'
}

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    const destination = registeredDestination(search.redirect)
    if (authenticated()) {
      throw redirect({ href: destination, replace: true })
    }
    return { destination }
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
  path: '/',
  beforeLoad: ({ location }) => {
    throw redirect({ to: '/home', search: location.search, hash: location.hash, replace: true })
  },
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/home',
  beforeLoad: ({ location }) => {
    if (!authenticated()) {
      throw redirect({
        to: passwordPath,
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  onEnter: ({ pathname }) => {
    const { tabs } = useLoginStore.getState()
    if (!tabs.includes(pathname)) useLoginStore.setState({ tabs: [...tabs, pathname] })
  },
  component: function Home() {
    const { profile, english } = useLoginStore()
    if (!profile) return null
    const role = roleLabels[profile.role]
    return (
      <HomePage
        userName={profile.username}
        roles={profile.roles ?? [roleCodes[profile.role]]}
        role={english ? role.en : role.zh}
        english={english}
      >
        <Logout />
      </HomePage>
    )
  },
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  homeRoute,
  loginRoute.addChildren([loginIndexRoute, ...loginRoutes]),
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
