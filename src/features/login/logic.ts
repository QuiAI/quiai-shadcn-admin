import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { fetchClient, useAuthStore } from '@/sdk'

function changedUser(previousUserId?: string, currentUserId?: string) {
  return Boolean(previousUserId && currentUserId && previousUserId !== currentUserId)
}

export function resolveLoginRedirect(
  redirect?: string,
  previousUserId?: string,
  currentUserId?: string,
): string {
  if (
    changedUser(previousUserId, currentUserId) ||
    !redirect?.startsWith('/') ||
    redirect.startsWith('//') ||
    redirect.includes('\\')
  ) {
    return '/home'
  }

  try {
    const url = new URL(redirect, 'https://localhost')
    const path = decodeURIComponent(url.pathname)
    if (
      url.origin !== 'https://localhost' ||
      path.startsWith('//') ||
      path.includes('\\') ||
      /^\/login(?:[/?#]|$)/i.test(path)
    ) {
      return '/home'
    }
    return url.pathname + url.search + url.hash
  } catch {
    return '/home'
  }
}

export const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
})

export type Credentials = z.infer<typeof loginSchema>

export const defaultAccount = {
  userId: 'soybean',
  role: 'super-admin',
  username: 'Soybean',
  password: '123456',
} as const

export const demoAccounts = [
  { userId: 'super', role: 'super-admin', username: 'Super', password: '123456' },
  { userId: 'admin', role: 'admin', username: 'Admin', password: '123456' },
  { userId: 'user', role: 'user', username: 'User', password: '123456' },
] as const

const profileSchema = z.object({
  userId: z.string().trim().min(1),
  username: z.string().trim().min(1),
  role: z.enum(['super-admin', 'admin', 'user']),
  permissions: z.array(z.enum(['order:read', 'order:write', 'order:delete', 'admin:all'])),
})
type Profile = z.infer<typeof profileSchema>

export const useLoginStore = create(
  persist(
    () => ({
      dark: false,
      english: false,
      username: '',
      previousUserId: '',
      profile: null as Profile | null,
    }),
    {
      name: 'soybean-login-preferences',
      // Retain the last identity for comparison, never trust a persisted profile.
      partialize: ({ dark, english, username, previousUserId }) => ({
        dark,
        english,
        username,
        previousUserId,
      }),
    },
  ),
)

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
        responses: AuthResponses<Profile>
      }
    }
  }
}

const rememberedStorage = useAuthStore.persist?.getOptions().storage
const tabStorage = createJSONStorage<ReturnType<typeof useAuthStore.getState>>(() => sessionStorage)

export function clearSession() {
  useAuthStore.getState().clearSession()
  const name = useAuthStore.persist?.getOptions().name
  if (name) {
    rememberedStorage?.removeItem(name)
    tabStorage?.removeItem(name)
  }
  useLoginStore.setState({ profile: null })
}

async function loadSession(token: string) {
  const { data } = await fetchClient.GET('/api/v1/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  const profile = profileSchema.parse(data)
  useLoginStore.setState({ profile, previousUserId: profile.userId })
  useAuthStore.getState().setSession(token, profile.permissions)
  return profile
}

export async function restoreSession() {
  // Prefer a remembered session, otherwise check only the current tab.
  if (!useAuthStore.getState().token && tabStorage && useAuthStore.persist) {
    useAuthStore.persist.setOptions({ storage: tabStorage })
    await useAuthStore.persist.rehydrate()
  }
  const { token } = useAuthStore.getState()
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

export async function login(credentials: Credentials, remember: boolean, redirect?: string) {
  const { data, response } = await fetchClient.POST('/api/v1/auth/login', { body: credentials })
  if (response.status === 401) return null
  if (!data?.token?.trim()) throw new Error('未获取到登录凭证')
  const { previousUserId } = useLoginStore.getState()
  const storage = remember ? rememberedStorage : tabStorage
  if (storage) useAuthStore.persist?.setOptions({ storage })
  const { userId, username } = await loadSession(data.token)
  useLoginStore.setState({ username: remember ? username : '' })
  return {
    username,
    switched: changedUser(previousUserId, userId),
    destination: resolveLoginRedirect(redirect, previousUserId, userId),
  }
}
