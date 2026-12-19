import {
  Outlet,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router'
import { z } from 'zod'
import { resolveLoginRedirect } from '@/features/login/logic'
import { LoginShell, LoginEntry, Logout, PasswordLogin } from '@/features/login/page'
import { Can, useAuthStore } from '@/sdk'

const rootRoute = createRootRoute({ component: Outlet })

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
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
  beforeLoad: ({ search }) => {
    if (useAuthStore.getState().token) {
      throw redirect({ href: resolveLoginRedirect(search.redirect), replace: true })
    }
  },
  component: PasswordLogin,
})

const alternateRoutes = (['reset-pwd', 'code-login', 'register'] as const).map((path) =>
  createRoute({
    getParentRoute: () => loginRoute,
    path,
    component: () => <LoginEntry entry={path} />,
  }),
)

const ordersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  status: z.enum(['all', 'pending', 'paid', 'cancelled']).default('all'),
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: ordersSearchSchema,
  beforeLoad: ({ location }) => {
    if (!useAuthStore.getState().token) {
      throw redirect({
        to: '/login/pwd-login',
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  component: () => (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="flex items-center justify-between border-b border-border px-6 py-3 font-medium">
        Soybean 管理系统
        <Logout />
      </header>
      <main data-testid="template-home" className="p-6 text-sm text-muted-foreground">
        <Can code="order:read" fallback="暂无访问权限">
          模板就绪：业务功能请放在 src/features/&lt;module&gt;/ 下。
        </Can>
      </main>
    </div>
  ),
})

const routeTree = rootRoute.addChildren([
  indexRoute,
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
