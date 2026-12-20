import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from 'react-error-boundary'
import { Toaster } from 'sonner'
import { ErrorFallback } from '@/components/ui/ErrorFallback'
import { passwordPath, restoreSession, useLoginStore } from '@/features/login/logic'
import { router } from '@/router'
import { initTelemetry, telemetry, useAuthStore } from '@/sdk'
import '@/styles/globals.css'
import '@/styles/login.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
})

function Application() {
  const { dark, english } = useLoginStore()
  useEffect(() => {
    document.documentElement.lang = english ? 'en' : 'zh-CN'
    document.documentElement.classList.toggle('dark', dark)
    document.title = english ? 'Soybean Admin' : 'Soybean 管理系统'
  }, [dark, english])
  return (
    <>
      <RouterProvider router={router} />
      <Toaster
        theme={dark ? 'dark' : 'light'}
        position="bottom-center"
        mobileOffset={{ top: 64 }}
      />
    </>
  )
}

async function start(rootEl: HTMLElement) {
  // Discard SDK defaults and persisted grants before any asynchronous startup work.
  const { token, clearSession } = useAuthStore.getState()
  if (typeof token !== 'string' || !token.trim()) clearSession()
  else useAuthStore.setState({ permissions: [] })
  initTelemetry()

  if (!import.meta.env.VITE_API_BASE) {
    const { startMocking } = await import('@/mocks/browser')
    startMocking()
  }

  await restoreSession()

  // Both explicit sign-out and an SDK 401 terminate the active session.
  const unsubscribe = useAuthStore.subscribe((state, previous) => {
    if (state.token?.trim()) return
    if (state.permissions.length || state.token !== null) state.clearSession()
    // A failed /auth/me during sign-in must leave the form and its redirect intact.
    if (!previous.token?.trim() || !useLoginStore.getState().profile) return
    useLoginStore.setState({ profile: null })
    queryClient.clear()
    router.clearCache()
    void router.navigate({ to: passwordPath, search: {}, replace: true })
  })
  import.meta.hot?.dispose(unsubscribe)

  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary
        FallbackComponent={ErrorFallback}
        onError={(err) => telemetry.captureError(err)}
      >
        <QueryClientProvider client={queryClient}>
          <Application />
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>,
  )
}

const rootEl = document.getElementById('root')
if (rootEl) void start(rootEl)
