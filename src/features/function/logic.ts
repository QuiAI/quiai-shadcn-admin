export function resolveRequestError(input: {
  code: 8888 | 7777 | 9999 | 2222 | 3333
  scenario:
    | 'direct-logout'
    | 'modal-logout'
    | 'token-expired'
    | 'duplicate-message'
    | 'duplicate-modal'
}): 'logout' | 'confirm-logout' | 'refresh' | 'message' | 'modal' {
  switch (input.code) {
    case 8888:
      return 'logout'
    case 7777:
      return input.scenario === 'modal-logout' ? 'confirm-logout' : 'modal'
    case 9999:
      return 'refresh'
    default:
      return 'message'
  }
}

export function createErrorDeduplicator(): {
  acquire(type: 'message' | 'modal', message: string): boolean
  release(type: 'message' | 'modal', message: string): void
  clear(): void
} {
  const active = { message: new Set<string>(), modal: new Set<string>() }
  return {
    acquire(type, message) {
      if (active[type].has(message)) return false
      active[type].add(message)
      return true
    },
    release(type, message) {
      active[type].delete(message)
    },
    clear() {
      active.message.clear()
      active.modal.clear()
    },
  }
}

export function createTokenRefreshCoordinator(options: {
  refresh: () => Promise<string>
  updateToken: (token: string) => void
  onFailure: () => void
  clearDelayMs: number
}): {
  refreshOnce(): Promise<string>
  replay<T>(request: (token: string) => Promise<T>): Promise<T>
  dispose(): void
} {
  let refreshTokenPromise: Promise<string> | undefined
  let clearTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false

  async function refresh() {
    try {
      const token = await options.refresh()
      if (disposed) throw new Error('续期任务已取消')
      if (!token.trim()) throw new Error('演示令牌为空')
      options.updateToken(token)
      return token
    } catch (error) {
      if (!disposed) options.onFailure()
      throw error
    } finally {
      // Late 9999 responses from the same burst share the settled promise too.
      if (!disposed) {
        clearTimer = setTimeout(() => {
          refreshTokenPromise = undefined
        }, options.clearDelayMs)
      }
    }
  }

  function refreshOnce() {
    if (disposed) return Promise.reject(new Error('续期任务已取消'))
    return (refreshTokenPromise ??= refresh())
  }

  return {
    refreshOnce,
    async replay(request) {
      const token = await refreshOnce()
      if (disposed) throw new Error('续期任务已取消')
      return request(token)
    },
    dispose() {
      disposed = true
      clearTimeout(clearTimer)
      refreshTokenPromise = undefined
    },
  }
}

export function createLogoutHandler(options: {
  cleanup: () => void
  clearSession: () => void
  redirectToLogin: () => void
}): () => void {
  let started = false
  return () => {
    if (started) return
    started = true
    options.cleanup()
    options.clearSession()
    options.redirectToLogin()
  }
}

export type Role = 'R_SUPER' | 'R_ADMIN' | 'R_USER'
type ButtonCode = 'B_CODE1' | 'B_CODE2' | 'B_CODE3'

const grants: Record<Role, readonly ButtonCode[]> = {
  R_SUPER: ['B_CODE1', 'B_CODE2', 'B_CODE3'],
  R_ADMIN: ['B_CODE2', 'B_CODE3'],
  R_USER: ['B_CODE3'],
}

export function hasAuth(role: Role | null, code: ButtonCode): boolean {
  return role !== null && grants[role].includes(code)
}

export function canAccessPath(path: string, role: Role | null): boolean {
  if (role === null) return false
  const pathname = path.replace(/[?#].*$/, '').replace(/\/+$/, '')
  if (pathname === '/function/super-page' || pathname === '/manage/role') {
    return role === 'R_SUPER'
  }
  if (
    pathname === '/function/admin-page' ||
    pathname === '/manage' ||
    pathname.startsWith('/manage/')
  ) {
    return role === 'R_SUPER' || role === 'R_ADMIN'
  }
  return true
}

export function filterAuthorizedTabs<T extends string | { path: string }>(
  tabs: readonly T[],
  role: Role | null,
): T[] {
  return tabs.filter((tab) => canAccessPath(typeof tab === 'string' ? tab : tab.path, role))
}

export function filterAuthorizedMenus<T extends { path: string; children?: T[] }>(
  menus: readonly T[],
  role: Role | null,
): T[]
export function filterAuthorizedMenus<T extends { path: string; children?: readonly T[] }>(
  menus: readonly T[],
  role: Role | null,
): T[]
export function filterAuthorizedMenus<T extends { path: string; children?: readonly T[] }>(
  menus: readonly T[],
  role: Role | null,
): T[] {
  return menus.flatMap((menu) => {
    if (!canAccessPath(menu.path, role)) return []
    if (!menu.children?.length) return [menu]
    const children = filterAuthorizedMenus(menu.children, role)
    return children.length ? [{ ...menu, children }] : []
  })
}

export function canSwitchRole(
  currentRole: Role | null,
  targetRole: Role,
  switching: boolean,
): boolean {
  return currentRole !== targetRole && !switching
}

export function isCurrentSwitchRequest(requestId: number, activeRequestId: number): boolean {
  return requestId === activeRequestId
}
