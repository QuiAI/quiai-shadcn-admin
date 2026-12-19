import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from 'react-error-boundary'
import { Toaster } from 'sonner'
import { ErrorFallback } from '@/components/ui/ErrorFallback'
import { restoreSession } from '@/features/login/logic'
import { router } from '@/router'
import { initTelemetry, telemetry, useAuthStore } from '@/sdk'
import '@/styles/globals.css'

initTelemetry()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
})

async function start(rootEl: HTMLElement) {
  // The read-only SDK initializes anonymous sessions with order:read.
  const { token, clearSession } = useAuthStore.getState()
  if (typeof token !== 'string' || !token.trim()) clearSession()

  if (!import.meta.env.VITE_API_BASE) {
    const { startMocking } = await import('@/mocks/browser')
    startMocking()
  }

  await restoreSession()

  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary
        FallbackComponent={ErrorFallback}
        onError={(err) => telemetry.captureError(err)}
      >
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
          <Toaster richColors position="top-right" />
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>,
  )
}

const rootEl = document.getElementById('root')
if (rootEl) void start(rootEl)
