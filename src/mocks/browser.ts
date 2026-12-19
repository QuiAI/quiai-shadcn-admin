import { getResponse } from 'msw'
import type { Middleware } from 'openapi-fetch'
import { fetchClient } from '@/sdk'
import { handlers } from './handlers'

// The template has no public/mockServiceWorker.js. Run MSW handlers at the SDK boundary.
export function startMocking() {
  const middleware: Middleware = {
    onRequest: ({ request }) => getResponse(handlers, request),
  }
  fetchClient.use(middleware)
  import.meta.hot?.dispose(() => fetchClient.eject(middleware))
}
