import { Link } from '@tanstack/react-router'
import { Loader2Icon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { create } from 'zustand'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  canSwitchRole,
  createErrorDeduplicator,
  createLogoutHandler,
  createTokenRefreshCoordinator,
  hasAuth,
  isCurrentSwitchRequest,
  resolveRequestError,
  type Role,
} from './logic'
import { createRequestMock, type Scenario } from './request-mock'

type Notice = { logout: boolean; message: string }

function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault()
  event.returnValue = true
}

function createDemo(search: string, showDialog: (notice: Notice) => void, onLogout: () => void) {
  const params = new URLSearchParams(search)
  const mock = createRequestMock(params.get('mockRefreshFail') === '1')
  const errors = createErrorDeduplicator()
  const toastIds = new Set<string | number>()
  let disposed = false
  let demoToken = ''
  let activeDialog: Notice | undefined

  function cleanup() {
    if (disposed) return
    disposed = true
    window.removeEventListener('beforeunload', warnBeforeUnload)
    coordinator.dispose()
    for (const id of toastIds) toast.dismiss(id)
    toastIds.clear()
    errors.clear()
  }

  const logout = createLogoutHandler({
    cleanup,
    clearSession() {
      demoToken = ''
      toast.dismiss('login-welcome')
    },
    redirectToLogin: onLogout,
  })
  const coordinator = createTokenRefreshCoordinator({
    refresh: mock.refresh,
    updateToken(token) {
      demoToken = token
    },
    onFailure: logout,
    clearDelayMs: 1000,
  })

  function notify(message: string) {
    if (!errors.acquire('message', message)) return
    const release = () => {
      errors.release('message', message)
      toastIds.delete(id)
    }
    const id = toast.error(message, {
      testId: 'request-error-toast',
      duration: 3000,
      closeButton: true,
      onDismiss: release,
      onAutoClose: release,
    })
    toastIds.add(id)
  }

  async function run(scenario: Scenario, messageCode?: 2222 | 3333) {
    const send = (token?: string) => mock.request(scenario, messageCode, token)
    const result = await send()
    if (disposed || result.code === 0) return
    const action = resolveRequestError(result)
    switch (action) {
      case 'logout':
        logout()
        break
      case 'confirm-logout':
      case 'modal': {
        if (activeDialog?.logout) return
        if (!errors.acquire('modal', result.message)) return
        if (activeDialog) errors.release('modal', activeDialog.message)
        const confirm = action === 'confirm-logout'
        if (confirm) window.addEventListener('beforeunload', warnBeforeUnload)
        activeDialog = { logout: confirm, message: result.message }
        showDialog(activeDialog)
        break
      }
      case 'message':
        notify(result.message)
        break
      case 'refresh': {
        const replay = await coordinator.replay(() => send(demoToken))
        if (!disposed && replay.code !== 0) notify(replay.message)
        break
      }
    }
  }

  function trigger(scenario: Scenario) {
    const count = scenario === 'direct-logout' || scenario === 'modal-logout' ? 1 : 3
    const requests = Array.from({ length: count }, () => run(scenario))
    if (scenario === 'duplicate-message' && params.get('messages') === 'both') {
      requests.push(...Array.from({ length: 3 }, () => run(scenario, 3333)))
    }
    void Promise.all(requests).catch(() => {
      if (!disposed) notify('请求失败，请稍后重试')
    })
  }

  function close() {
    if (!activeDialog) return
    if (activeDialog.logout) logout()
    else errors.release('modal', activeDialog.message)
    activeDialog = undefined
  }

  return { trigger, close, cleanup }
}

function DemoCard({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card data-testid={id} className="min-w-0 gap-4 border-0 py-4">
      <CardHeader className="gap-0 px-4 sm:px-5">
        <CardTitle className="text-base leading-6">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3 px-4 sm:px-5">{children}</CardContent>
    </Card>
  )
}

const warning = 'dark:bg-destructive dark:text-background dark:hover:bg-destructive/90'

export function FunctionRequestPage({
  search,
  onLogout,
}: {
  search: string
  onLogout: () => void
}) {
  const demo = useRef<ReturnType<typeof createDemo> | null>(null)
  const duplicateTrigger = useRef<HTMLButtonElement>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    const session = createDemo(search, setNotice, onLogout)
    demo.current = session
    return () => {
      demo.current = null
      session.cleanup()
    }
  }, [search, onLogout])

  return (
    <div data-testid="function-request-page" className="flex min-w-0 flex-col gap-4">
      <DemoCard id="request-direct-logout-card" title="请求失败后登出用户">
        <Button
          data-testid="request-direct-logout-trigger"
          variant="destructive"
          className={warning}
          onClick={() => demo.current?.trigger('direct-logout')}
        >
          触发
        </Button>
      </DemoCard>
      <DemoCard id="request-modal-logout-card" title="请求失败后弹出模态框再登出用户">
        <Button
          data-testid="request-modal-logout-trigger"
          variant="destructive"
          className={warning}
          onClick={() => demo.current?.trigger('modal-logout')}
        >
          触发
        </Button>
      </DemoCard>
      <DemoCard id="request-token-refresh-card" title="请求的 token 已过期刷新 token">
        <Button
          data-testid="request-token-refresh-trigger"
          variant="outline"
          onClick={() => demo.current?.trigger('token-expired')}
        >
          触发
        </Button>
      </DemoCard>
      <DemoCard id="request-duplicate-error-card" title="重复请求错误只出现一次">
        <Button
          data-testid="request-duplicate-message-trigger"
          variant="outline"
          onClick={() => demo.current?.trigger('duplicate-message')}
        >
          重复请求错误(Message)
        </Button>
        <Button
          ref={duplicateTrigger}
          data-testid="request-duplicate-modal-trigger"
          variant="outline"
          onClick={() => demo.current?.trigger('duplicate-modal')}
        >
          重复请求错误(Modal)
        </Button>
      </DemoCard>
      {notice && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (open) return
            demo.current?.close()
            setNotice(null)
          }}
        >
          <AlertDialogContent
            data-testid={notice.logout ? 'request-logout-dialog' : 'request-duplicate-dialog'}
            className="soybean-ui border-border text-foreground"
            onEscapeKeyDown={(event) => {
              if (notice.logout) event.preventDefault()
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              if (!notice.logout) duplicateTrigger.current?.focus()
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{notice.logout ? '退出登录' : '请求错误'}</AlertDialogTitle>
              <AlertDialogDescription>{notice.message}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                data-testid={
                  notice.logout ? 'request-logout-close' : 'request-duplicate-dialog-close'
                }
              >
                关闭
              </AlertDialogCancel>
              {notice.logout && (
                <AlertDialogAction
                  data-testid="request-logout-confirm"
                  variant="destructive"
                  className={warning}
                >
                  确认
                </AlertDialogAction>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}

const accounts = [
  { role: 'R_SUPER', testId: 'toggle-auth-switch-super', zh: '超级管理员', en: 'Super admin' },
  { role: 'R_ADMIN', testId: 'toggle-auth-switch-admin', zh: '管理员', en: 'Admin' },
  { role: 'R_USER', testId: 'toggle-auth-switch-user', zh: '普通用户', en: 'User' },
] as const

const permissions = [
  {
    code: 'B_CODE1',
    testId: 'toggle-auth-b-code1',
    zh: '超级管理员可见',
    en: 'Super admin visible',
  },
  { code: 'B_CODE2', testId: 'toggle-auth-b-code2', zh: '管理员可见', en: 'Admin visible' },
  {
    code: 'B_CODE3',
    testId: 'toggle-auth-b-code3',
    zh: '管理员和用户可见',
    en: 'Admin and user visible',
  },
] as const

// The shell remounts on account changes. Keep the switch lock across that remount.
const useSwitchState = create(() => ({
  pending: null as Role | null,
  requestId: 0,
  failedFor: null as string | null,
}))

interface ToggleAuthProps {
  role: Role
  username: string
  english: boolean
  switchAccount: (role: Role, isCurrent: () => boolean) => Promise<void>
}

export function ToggleAuthPage({ role, username, english, switchAccount }: ToggleAuthProps) {
  const { pending, failedFor } = useSwitchState()

  async function handleToggleAccount(target: Role) {
    const state = useSwitchState.getState()
    if (!canSwitchRole(role, target, state.pending !== null)) return

    const requestId = state.requestId + 1
    useSwitchState.setState({ pending: target, requestId, failedFor: null })
    const isCurrent = () => isCurrentSwitchRequest(requestId, useSwitchState.getState().requestId)
    try {
      await switchAccount(target, isCurrent)
    } catch {
      if (isCurrent()) useSwitchState.setState({ failedFor: username })
    } finally {
      if (isCurrent()) useSwitchState.setState({ pending: null })
    }
  }

  return (
    <section data-testid="toggle-auth-page" className="flex min-w-0 flex-col gap-4">
      <Card data-testid="toggle-auth-account-card" className="gap-0 border-0 py-0">
        <CardHeader className="block border-b border-border px-4 py-3 [.border-b]:pb-3">
          <CardTitle className="text-base leading-6 font-medium">
            {english ? 'Toggle auth' : '切换权限'}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 py-3">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] rounded-sm border border-border text-sm">
            <dt className="flex items-center border-r border-border bg-muted/70 px-3 py-2.5">
              {english ? 'User role' : '用户角色'}
            </dt>
            <dd className="flex min-w-0 flex-wrap items-center gap-2 px-3 py-2.5">
              <Badge
                data-testid="toggle-auth-current-role"
                aria-live="polite"
                variant="outline"
                className="rounded-sm border-primary/40 bg-primary/10 text-primary"
              >
                {role}
              </Badge>
              <span className="truncate text-muted-foreground">{username}</span>
            </dd>
            <dt className="flex items-center border-t border-r border-border bg-muted/70 px-3 py-2.5">
              {english ? 'Switch account' : '切换账号'}
            </dt>
            <dd className="min-w-0 border-t border-border px-3 py-2.5">
              <div className="flex flex-wrap gap-3">
                {accounts.map((account) => {
                  const selected = role === account.role
                  const loading = pending === account.role
                  return (
                    <Button
                      key={account.role}
                      data-testid={account.testId}
                      type="button"
                      variant={selected ? 'default' : 'outline'}
                      className="h-8 shadow-none"
                      aria-pressed={selected}
                      aria-busy={loading}
                      disabled={pending !== null && !loading}
                      onClick={() => void handleToggleAccount(account.role)}
                    >
                      {loading && (
                        <Loader2Icon
                          data-testid="toggle-auth-switch-loading"
                          aria-hidden="true"
                          className="motion-safe:animate-spin"
                        />
                      )}
                      {english ? account.en : account.zh}
                    </Button>
                  )
                })}
              </div>
            </dd>
          </dl>
          {failedFor === username && (
            <p
              data-testid="toggle-auth-switch-error"
              role="alert"
              className="mt-3 text-sm text-destructive"
            >
              {english
                ? 'Could not switch accounts. Please try again.'
                : '切换账号失败，请稍后重试。'}
            </p>
          )}
        </CardContent>
      </Card>
      <Card data-testid="toggle-auth-permission-card" className="gap-0 border-0 py-0">
        <CardHeader className="block border-b border-border px-4 py-3 [.border-b]:pb-3">
          <CardTitle
            data-testid="toggle-auth-permission-title"
            className="text-base leading-6 font-medium"
          >
            hasAuth
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 px-4 py-3">
          {permissions
            .filter(({ code }) => hasAuth(role, code))
            .map(({ code, testId, zh, en }) => (
              <Button
                key={code}
                data-testid={testId}
                type="button"
                variant="outline"
                className="h-8 shadow-none"
              >
                {english ? en : zh}
              </Button>
            ))}
        </CardContent>
      </Card>
    </section>
  )
}

export function MenuCategoryPage({ title, english }: { title: string; english: boolean }) {
  return (
    <Card className="gap-0 border-0 py-0">
      <CardHeader className="block border-b border-border px-4 py-3 [.border-b]:pb-3">
        <CardTitle className="text-base leading-6 font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {english
            ? 'This category has no implemented examples yet.'
            : '该分类的示例功能尚未接入。'}
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to="/function/toggle-auth">{english ? 'Toggle auth' : '切换权限'}</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
