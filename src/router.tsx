import {
  Outlet,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router'
import { z } from 'zod'
import { AccountShell, HomePage } from '@/features/home/page'
import { ProfilePage } from '@/features/home/profile'
import {
  loginViews,
  passwordPath,
  protectedPaths,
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

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    if (authenticated()) {
      throw redirect({ href: resolveLoginRedirect(search.redirect), replace: true })
    }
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

const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'authenticated',
  beforeLoad: ({ location }) => {
    if (!authenticated()) {
      throw redirect({
        to: passwordPath,
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  component: function ProtectedLayout() {
    const { profile, english } = useLoginStore()
    if (!profile) return null
    return (
      <AccountShell english={english} logout={<Logout />}>
        <Outlet />
      </AccountShell>
    )
  },
})

function trackTab({ pathname }: { pathname: string }) {
  const { tabs } = useLoginStore.getState()
  if (!tabs.includes(pathname)) useLoginStore.setState({ tabs: [...tabs, pathname] })
}

const homeRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: protectedPaths.home,
  onEnter: trackTab,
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
      />
    )
  },
})

const profileRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: protectedPaths.profile,
  onEnter: trackTab,
  component: function Profile() {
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
  },
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  protectedRoute.addChildren([homeRoute, profileRoute]),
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
