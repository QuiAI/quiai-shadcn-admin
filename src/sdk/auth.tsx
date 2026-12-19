import type { ReactNode } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PermissionCode = 'order:read' | 'order:write' | 'order:delete' | 'admin:all'

interface AuthState {
  token: string | null
  permissions: PermissionCode[]
  setSession: (token: string, permissions: PermissionCode[]) => void
  clearSession: () => void
  hasPermission: (code: PermissionCode) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      permissions: ['order:read'],
      setSession: (token, permissions) => set({ token, permissions }),
      clearSession: () => set({ token: null, permissions: [] }),
      hasPermission: (code) => {
        const list = get().permissions
        return list.includes('admin:all') || list.includes(code)
      },
    }),
    { name: 'quiteer-auth-session' },
  ),
)

export function Can({
  code,
  fallback = null,
  children,
}: {
  code: PermissionCode
  fallback?: ReactNode
  children: ReactNode
}) {
  const allowed = useAuthStore((s) => s.hasPermission(code))
  return allowed ? <>{children}</> : <>{fallback}</>
}
