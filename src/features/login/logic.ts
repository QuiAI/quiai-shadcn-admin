import { z } from 'zod'
import { createJSONStorage } from 'zustand/middleware'
import { fetchClient, useAuthStore, type PermissionCode } from '@/sdk'

export function resolveLoginRedirect(redirect?: string): string {
  if (!redirect?.startsWith('/') || redirect.startsWith('//') || redirect.includes('\\')) return '/'

  try {
    const url = new URL(redirect, 'https://localhost')
    const path = decodeURIComponent(url.pathname)
    if (
      url.origin !== 'https://localhost' ||
      path.startsWith('//') ||
      path.includes('\\') ||
      /^\/login(?:\/|$)/i.test(path)
    ) {
      return '/'
    }
    return url.pathname + url.search + url.hash
  } catch {
    return '/'
  }
}

export const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
})

export type Credentials = z.infer<typeof loginSchema>

export const demoAccounts = [
  { role: 'super-admin', username: 'super', password: '123456' },
  { role: 'admin', username: 'admin', password: '123456' },
  { role: 'user', username: 'user', password: '123456' },
] as const

type Json<T> = { content: { 'application/json': T } }
type AuthResponses<T> = { 200: Json<T>; 401: Json<{ message: string }> }

// The generated template schema only contains orders. Keep the demo contract local.
declare module '@/sdk/schema' {
  interface paths {
    '/api/v1/auth/login': {
      post: {
        requestBody: Json<Credentials>
        responses: AuthResponses<{ token: string }>
      }
    }
    '/api/v1/auth/me': {
      get: {
        responses: AuthResponses<{ username: string; role: string; permissions: PermissionCode[] }>
      }
    }
  }
}

const rememberedStorage = useAuthStore.persist?.getOptions().storage
const tabStorage = createJSONStorage<ReturnType<typeof useAuthStore.getState>>(() => sessionStorage)

async function loadSession(token: string) {
  const { data } = await fetchClient.GET('/api/v1/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!Array.isArray(data?.permissions)) throw new Error('无法获取用户信息')
  useAuthStore.getState().setSession(token, data.permissions)
}

export async function restoreSession() {
  // Prefer a remembered session, otherwise check only the current tab.
  if (!useAuthStore.getState().token && tabStorage && useAuthStore.persist) {
    useAuthStore.persist.setOptions({ storage: tabStorage })
    await useAuthStore.persist.rehydrate()
  }
  const { token, clearSession } = useAuthStore.getState()
  if (typeof token !== 'string' || !token.trim()) {
    clearSession()
    return
  }
  useAuthStore.setState({ permissions: [] })
  try {
    await loadSession(token)
  } catch {
    clearSession()
  }
}

export async function login(credentials: Credentials, remember: boolean) {
  const { data, response } = await fetchClient.POST('/api/v1/auth/login', { body: credentials })
  if (response.status === 401) return false
  if (!data?.token?.trim()) throw new Error('未获取到登录凭证')
  const storage = remember ? rememberedStorage : tabStorage
  if (storage) useAuthStore.persist?.setOptions({ storage })
  await loadSession(data.token)
  return true
}
