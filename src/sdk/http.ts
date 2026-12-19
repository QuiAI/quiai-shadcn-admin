import createFetchClient, { type Middleware } from 'openapi-fetch'
import createClient from 'openapi-react-query'
import { toast } from 'sonner'
import { useAuthStore } from './auth'
import type { paths } from './schema'
import { telemetry } from './telemetry'

const authAndErrorMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = useAuthStore.getState().token
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`)
    }
    return request
  },
  async onResponse({ response }) {
    if (!response.ok) {
      if (response.status === 401) {
        useAuthStore.getState().clearSession()
      }
      const msg = `请求失败 (${response.status}): ${response.url}`
      toast.error(msg)
      telemetry.captureError(new Error(msg), { status: response.status, url: response.url })
    }
    return response
  },
}

export const fetchClient = createFetchClient<paths>({
  baseUrl: (import.meta.env.VITE_API_BASE as string | undefined) ?? '',
})

fetchClient.use(authAndErrorMiddleware)

export const $api = createClient(fetchClient)
