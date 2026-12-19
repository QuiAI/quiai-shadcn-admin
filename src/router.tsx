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
import { resolveLoginRedirect, useLoginStore } from '@/features/login/logic'
import { LoginShell, LoginEntry, Logout, PasswordLogin, roleLabels } from '@/features/login/page'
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
    throw redirect({ to: '/login/pwd-login', search, replace: true })
  },
})

const passwordRoute = createRoute({
  getParentRoute: () => loginRoute,
  path: 'pwd-login',
  component: PasswordLogin,
})

const alternateRoutes = (['reset-pwd', 'code-login', 'register'] as const).map((path) =>
  createRoute({
    getParentRoute: () => loginRoute,
    path,
    component: () => <LoginEntry entry={path} />,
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
        to: '/login/pwd-login',
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  component: function Home() {
    const { profile, english, dark } = useLoginStore()
    if (!profile) return null
    const role = roleLabels[profile.role]
    return (
      <HomePage
        username={profile.username}
        role={english ? role.en : role.zh}
        english={english}
        dark={dark}
      >
        <Logout />
      </HomePage>
    )
  },
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  homeRoute,
  loginRoute.addChildren([loginIndexRoute, passwordRoute, ...alternateRoutes]),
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
