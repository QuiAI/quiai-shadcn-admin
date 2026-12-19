import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router'
import { z } from 'zod'
import { useAuthStore } from '@/sdk'

const rootRoute = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-3 text-sm font-medium">
        Quiteer Forge Admin Template
      </header>
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  ),
})

const ordersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  status: z.enum(['all', 'pending', 'paid', 'cancelled']).default('all'),
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: ordersSearchSchema,
  beforeLoad: () => {
    if (!useAuthStore.getState().hasPermission('order:read')) {
      throw redirect({ to: '/' })
    }
  },
  component: () => (
    <div data-testid="template-home" className="text-sm text-muted-foreground">
      模板就绪：业务功能请放在 src/features/&lt;module&gt;/ 下。
    </div>
  ),
})

const routeTree = rootRoute.addChildren([indexRoute])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
