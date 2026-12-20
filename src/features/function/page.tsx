import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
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
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  createErrorDeduplicator,
  createLogoutHandler,
  createTokenRefreshCoordinator,
  resolveRequestError,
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
