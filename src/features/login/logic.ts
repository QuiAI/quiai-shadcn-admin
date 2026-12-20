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
  register: { path: 'register', zh: '注册账号', en: 'Register' },
  reset: { path: 'reset-pwd', zh: '重置密码', en: 'Reset password' },
} as const

export const passwordPath = `/login/${loginViews.password.path}` as const
export const protectedPaths = { home: '/home', profile: '/profile' } as const
const fallbackPaths = new Set<string>(Object.values(protectedPaths))
type RedirectCheck = (path: string) => boolean | undefined
let checkRegisteredPath: RedirectCheck | undefined

export function registerLoginRedirectCheck(check: RedirectCheck) {
  checkRegisteredPath = check
}

export function resolveLoginRedirect(value?: string): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return protectedPaths.home
  }

  try {
    // URL parsing strips some control characters and normalizes dot segments.
    if (/[\\\p{Cc}]/u.test(decodeURIComponent(value))) return protectedPaths.home
    const url = new URL(value, 'https://localhost')
    const path = url.pathname.replace(/\/$/, '')
    if (
      url.origin !== 'https://localhost' ||
      url.pathname !== value.split(/[?#]/, 1)[0] ||
      !(checkRegisteredPath?.(path) ?? fallbackPaths.has(path))
    ) {
      return protectedPaths.home
    }
    return url.pathname + url.search + url.hash
  } catch {
    return protectedPaths.home
  }
}

export function checkTabClear(lastLoginUserId: string | null | undefined, userId: string): boolean {
  return !lastLoginUserId || lastLoginUserId !== userId
}

function loginDestination(switched: boolean, redirect?: string) {
  return switched ? protectedPaths.home : resolveLoginRedirect(redirect)
}

export function redirectFromLogin(
  lastLoginUserId: string | null | undefined,
  userId: string,
  redirect?: string,
): string {
  return loginDestination(checkTabClear(lastLoginUserId, userId), redirect)
}

const passwordPattern = /^\w{6,18}$/

export const loginSchema = z.object({
  username: z
    .string()
    .min(1, '请输入用户名')
    .regex(/^[\u4E00-\u9FA5a-zA-Z0-9_-]{4,16}$/, '请输入 4–16 位中文、字母、数字、下划线或短横线'),
  password: z
    .string()
    .min(1, '请输入密码')
    .regex(passwordPattern, '密码须为 6–18 位字母、数字或下划线'),
})

export type Credentials = z.infer<typeof loginSchema>

const phonePattern = /^1[3-9]\d{9}$/

export function validateCaptchaPhone(phone: string): 'required' | 'invalid' | null {
  if (!phone.trim()) return 'required'
  return phonePattern.test(phone) ? null : 'invalid'
}

const requiredText = z.string().refine((value) => value.trim() !== '', 'required')
const codeLoginSchema = z.object({
  phone: requiredText.pipe(z.string().regex(phonePattern, 'invalid')),
  code: requiredText.pipe(z.string().regex(/^\d{6}$/, 'invalid')),
})

export function validateCodeLogin(input: { phone: string; code: string }): {
  phone?: 'required' | 'invalid'
  code?: 'required' | 'invalid'
} {
  const result = codeLoginSchema.safeParse(input)
  const errors: ReturnType<typeof validateCodeLogin> = {}
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0]
      if (field === 'phone' || field === 'code') {
        errors[field] = issue.message === 'required' ? 'required' : 'invalid'
      }
    }
  }
  return errors
}

export function validateRegisterForm(input: {
  phone: string
  code: string
  password: string
  confirmPassword: string
}): {
  phone?: 'required' | 'invalid'
  code?: 'required' | 'invalid'
  password?: 'required' | 'invalid'
  confirmPassword?: 'required' | 'mismatch'
} {
  const errors: ReturnType<typeof validateRegisterForm> = validateCodeLogin(input)
  if (!input.password.trim()) {
    errors.password = 'required'
  } else if (!loginSchema.shape.password.safeParse(input.password).success) {
    errors.password = 'invalid'
  }
  if (!input.confirmPassword.trim()) {
    errors.confirmPassword = 'required'
  } else if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'mismatch'
  }
  return errors
}

export function validateResetPassword(
  input: { phone: string; code: string; password: string; confirmPassword: string },
  action: 'sendCode' | 'submit',
): Partial<Record<'phone' | 'code' | 'password' | 'confirmPassword', string>> {
  if (action === 'sendCode') {
    const phone = validateCaptchaPhone(input.phone)
    return phone ? { phone } : {}
  }

  const errors: ReturnType<typeof validateResetPassword> = validateCodeLogin(input)
  if (!input.password.trim()) errors.password = 'required'
  else if (!passwordPattern.test(input.password)) errors.password = 'invalid'
  if (!input.confirmPassword.trim()) errors.confirmPassword = 'required'
  else if (input.confirmPassword !== input.password) errors.confirmPassword = 'mismatch'
  return errors
}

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

async function loadSession(token: string, shouldClearTabs: typeof checkTabClear) {
  // Keep the new token out of persistent storage until the profile is valid.
  const { data } = await fetchClient.GET('/api/v1/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  const profile = profileSchema.parse(data)
  const { previousUserId: lastLoginUserId } = useLoginStore.getState()
  const switched = shouldClearTabs(lastLoginUserId, profile.userId)
  useLoginStore.setState({
    profile,
    previousUserId: profile.userId,
    ...(switched && { tabs: [], username: '' }),
  })
  useAuthStore.getState().setSession(token, profile.permissions)
  return { lastLoginUserId, userId: profile.userId, username: profile.username, switched }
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
    await loadSession(token, checkTabClear)
  } catch {
    clearSession()
  }
}

export class LoginRequestError extends Error {}

export async function login(credentials: Credentials, remember: boolean, redirect?: string) {
  const session = await login.startSession(credentials, remember, checkTabClear)
  if (!session) return null
  const { username, switched } = session
  return { destination: loginDestination(switched, redirect), switched, username }
}

// The page clears query and router caches before the new session becomes visible.
login.startSession = async function (
  credentials: Credentials,
  remember: boolean,
  shouldClearTabs: typeof checkTabClear,
) {
  let token: string
  try {
    const { data, response } = await fetchClient.POST('/api/v1/auth/login', { body: credentials })
    if (response.status === 401) {
      clearSession()
      return null
    }
    token = z.string().trim().min(1).parse(data?.token)
  } catch (cause) {
    clearSession()
    throw new LoginRequestError('登录请求失败', { cause })
  }

  try {
    const storage = remember ? rememberedStorage : tabStorage
    if (storage) useAuthStore.persist?.setOptions({ storage })
    const session = await loadSession(token, shouldClearTabs)
    useLoginStore.setState({ username: remember ? session.username : '' })
    return session
  } catch (error) {
    clearSession()
    throw error
  }
}
