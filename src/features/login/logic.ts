import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { fetchClient, useAuthStore } from '@/sdk'

export const loginViews = {
  password: { path: 'pwd-login', zh: '密码登录', en: 'Password login' },
  code: {
    path: 'code-login',
    zh: '验证码登录',
    en: 'Code login',
    hint: '演示环境不发送验证码。请返回密码登录，选择快捷身份登录。',
    hintEn: 'Codes are unavailable in this demo. Choose an account on the password login page.',
  },
  register: {
    path: 'register',
    zh: '注册账号',
    en: 'Register',
    hint: '体验系统无需注册。返回密码登录后，可选择超级管理员、管理员或普通用户。',
    hintEn: 'No registration is needed. Return to password login to choose an account.',
  },
  reset: {
    path: 'reset-pwd',
    zh: '重置密码',
    en: 'Reset password',
    hint: '演示账号使用固定密码。返回密码登录后，点击快捷身份即可登录。',
    hintEn: 'Demo passwords are fixed. Return to password login and choose an account.',
  },
} as const

export const passwordPath = `/login/${loginViews.password.path}` as const

export function resolveLoginRedirect(value?: string): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return '/home'
  }

  try {
    const url = new URL(value, 'https://localhost')
    const path = decodeURIComponent(url.pathname)
    if (
      url.origin !== 'https://localhost' ||
      path === '/' ||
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
  username: z
    .string()
    .min(1, '请输入用户名')
    .regex(
      /^[\u4E00-\u9FA5a-zA-Z0-9_-]{4,16}$/,
      '用户名须为 4–16 位中文、字母、数字、下划线或短横线',
    ),
  password: z
    .string()
    .min(1, '请输入密码')
    .regex(/^\w{6,18}$/, '密码须为 6–18 位字母、数字或下划线'),
})

export type Credentials = z.infer<typeof loginSchema>

export const demoAccounts = [
  { userId: 'super', role: 'super-admin', username: 'Super', password: '123456' },
  { userId: 'admin', role: 'admin', username: 'Admin', password: '123456' },
  { userId: 'user', role: 'user', username: 'User', password: '123456' },
] as const

export const roleCodes = {
  'super-admin': 'R_SUPER',
  admin: 'R_ADMIN',
  user: 'R_USER',
} as const

const profileSchema = z.object({
  userId: z.string().trim().min(1),
  username: z.string().trim().min(1),
  role: z.enum(['super-admin', 'admin', 'user']),
  roles: z.array(z.string().min(1)).min(1).optional(),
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
      tabs: [] as string[],
      profile: null as Profile | null,
    }),
    {
      name: 'soybean-login-preferences',
      // Retain the last identity for comparison, never trust a persisted profile.
      partialize: ({ dark, english, username, previousUserId, tabs }) => ({
        dark,
        english,
        username,
        previousUserId,
        tabs,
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
  const { previousUserId } = useLoginStore.getState()
  const switched = Boolean(previousUserId && previousUserId !== profile.userId)
  useLoginStore.setState({
    profile,
    previousUserId: profile.userId,
    ...(switched && { tabs: [], username: '' }),
  })
  useAuthStore.getState().setSession(token, profile.permissions)
  return { username: profile.username, switched }
}

export async function restoreSession() {
  try {
    // Never import grants from a saved tab. Only /auth/me can restore them.
    let { token } = useAuthStore.getState()
    const name = useAuthStore.persist?.getOptions().name
    if (!token && tabStorage && name) {
      const saved = await tabStorage.getItem(name)
      token = saved?.state.token ?? null
      useAuthStore.persist.setOptions({ storage: tabStorage })
    }
    if (typeof token !== 'string' || !token.trim()) {
      clearSession()
      return
    }
    await loadSession(token)
  } catch {
    clearSession()
  }
}

export async function login(credentials: Credentials, remember: boolean, redirect?: string) {
  const { data, response } = await fetchClient.POST('/api/v1/auth/login', { body: credentials })
  if (response.status === 401) return null
  if (!data?.token?.trim()) throw new Error('未获取到登录凭证')
  const storage = remember ? rememberedStorage : tabStorage
  if (storage) useAuthStore.persist?.setOptions({ storage })
  const { switched, username } = await loadSession(data.token)
  useLoginStore.setState({ username: remember ? username : '' })
  return {
    username,
    switched,
    destination: switched ? '/home' : resolveLoginRedirect(redirect),
  }
}
