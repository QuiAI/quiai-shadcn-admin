import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Link, Outlet, useRouter, useSearch } from '@tanstack/react-router'
import {
  Crown,
  Eye,
  EyeOff,
  Languages,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { CodeLogin } from './code-login'
import {
  LoginRequestError,
  checkTabClear,
  clearSession,
  defaultAccount,
  demoAccounts,
  login,
  loginSchema,
  loginViews,
  passwordPath,
  redirectFromLogin,
  registerLoginRedirectCheck,
  useLoginStore,
  type Credentials,
} from './logic'

// Read TanStack's initialized route index lazily, before RouterProvider mounts.
registerLoginRedirectCheck((path) => {
  const routes =
    (typeof window !== 'undefined' && window.__TSR_ROUTER__) ||
    globalThis.__TSR_CACHE__?.processRouteTreeResult
  // The server route index can outlive a module reload. Compare registrations
  // within that tree, since a reloaded LoginShell has a new function identity.
  const app = routes?.routesById['/_app']
  const loginRoute = routes?.routesByPath[passwordPath]?.parentRoute
  if (!app || loginRoute?.id !== '/login' || loginRoute.parentRoute !== app.parentRoute) {
    return undefined
  }

  const route = routes.routesByPath[path]
  // External actions have neither a page nor a section redirect.
  return (
    route?.parentRoute === app &&
    route.fullPath === path &&
    !path.includes('$') &&
    Boolean(route.options.component || route.options.beforeLoad)
  )
})

function LoginTools() {
  const { dark, english } = useLoginStore()
  const themeLabel = dark
    ? english
      ? 'Light mode'
      : '浅色模式'
    : english
      ? 'Dark mode'
      : '暗色模式'
  const languageLabel = english ? 'Language' : '切换语言'

  return (
    <div className="flex w-9 flex-col items-center sm:w-12">
      <Button
        data-testid="login-theme-toggle"
        variant="ghost"
        size="icon-sm"
        title={themeLabel}
        aria-label={themeLabel}
        aria-pressed={dark}
        onClick={() => useLoginStore.setState({ dark: !dark })}
      >
        {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            data-testid="login-language-switch"
            variant="ghost"
            size="icon-sm"
            aria-label={languageLabel}
            title={languageLabel}
          >
            <Languages className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="soybean-ui border-border">
          <DropdownMenuRadioGroup
            value={english ? 'en' : 'zh'}
            onValueChange={(value) => useLoginStore.setState({ english: value === 'en' })}
          >
            <DropdownMenuRadioItem value="zh">中文</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export function LoginShell() {
  const { dark, english } = useLoginStore()
  return (
    <main
      data-testid="login-page"
      data-theme={dark ? 'dark' : 'light'}
      className="soybean-ui login-background relative isolate flex min-h-dvh items-center justify-center px-3 py-6"
    >
      <div className="login-waves" aria-hidden="true" />
      <Card data-testid="login-card" className="login-card min-w-0 gap-8 border-0 py-8">
        <CardHeader data-testid="login-header" className="flex items-center justify-between">
          <span data-testid="login-logo" className="soybean-logo">
            <Sprout className="size-3/4" aria-hidden="true" />
          </span>
          <h1 data-testid="login-title" className="login-title font-semibold">
            {english ? 'Soybean Admin' : 'Soybean 管理系统'}
          </h1>
          <LoginTools />
        </CardHeader>
        <CardContent>
          <Outlet />
        </CardContent>
      </Card>
    </main>
  )
}

type LoginView = (typeof loginViews)[keyof typeof loginViews]

export function LoginEntry({ view }: { view: LoginView }) {
  const english = useLoginStore((state) => state.english)
  const search = useSearch({ from: '/login' })
  return (
    <>
      <h2 data-testid="login-subtitle" className="mb-4 text-lg font-semibold">
        {english ? view.en : view.zh}
      </h2>
      {view.path === loginViews.code.path ? (
        <CodeLogin />
      ) : 'hint' in view ? (
        <div className="space-y-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {english ? view.hintEn : view.hint}
          </p>
          <Button asChild className="h-10 w-full rounded-full">
            <Link data-testid="login-back-pwd" to={passwordPath} search={search}>
              {english ? 'Back to password login' : '返回密码登录'}
            </Link>
          </Button>
        </div>
      ) : (
        <PasswordLogin />
      )}
    </>
  )
}

export const roleLabels = {
  'super-admin': {
    zh: '超级管理员',
    en: 'Super admin',
    Icon: Crown,
    testId: 'login-quick-super',
  },
  admin: { zh: '管理员', en: 'Admin', Icon: ShieldCheck, testId: 'login-quick-admin' },
  user: { zh: '普通用户', en: 'User', Icon: UserRound, testId: 'login-quick-user' },
}

function PasswordLogin() {
  const { english, username } = useLoginStore()
  const [remember, setRemember] = useState(Boolean(username))
  const [visible, setVisible] = useState(false)
  const search = useSearch({ from: '/login' })
  const router = useRouter()
  const queryClient = useQueryClient()
  const {
    register,
    reset,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: username || defaultAccount.username,
      password: username ? '' : defaultAccount.password,
    },
  })

  const submit = handleSubmit(async (credentials) => {
    let result
    try {
      result = await login.startSession(credentials, remember, (lastLoginUserId, userId) => {
        if (!checkTabClear(lastLoginUserId, userId)) return false
        queryClient.clear()
        router.clearCache()
        return true
      })
    } catch (error) {
      setError('root', { type: error instanceof LoginRequestError ? 'auth' : 'profile' })
      return
    }
    if (!result) {
      setError('root', { type: 'credentials' })
      return
    }
    const destination = redirectFromLogin(result.lastLoginUserId, result.userId, search.redirect)
    toast.success(
      <span data-testid="login-welcome">
        {english ? 'Welcome back, ' : '欢迎回来，'}
        {result.username}
      </span>,
      { id: 'login-welcome', position: 'top-right' },
    )
    await router.navigate({ href: destination, replace: true })
  })

  const usernameHint = english ? 'Enter your username' : '请输入用户名'
  const passwordHint = english ? 'Enter your password' : '请输入密码'
  const { reset: resetView, code, register: registerView } = loginViews

  return (
    <form
      data-testid="login-form"
      className="flex flex-col"
      noValidate
      onSubmit={submit}
      onInput={() => {
        if (errors.root) clearErrors('root')
      }}
    >
      <div className="login-field">
        <div className="relative">
          <UserRound aria-hidden="true" className="login-field-icon" />
          <Input
            {...register('username')}
            data-testid="login-username"
            readOnly={isSubmitting}
            autoComplete="username"
            aria-label={english ? 'Username' : '用户名'}
            placeholder={usernameHint}
            className="h-10 pl-10 shadow-none dark:bg-transparent"
            aria-invalid={!!errors.username}
            aria-describedby={errors.username && 'username-error'}
          />
        </div>
        {errors.username && (
          <p
            id="username-error"
            data-testid="login-username-error"
            role="alert"
            className="login-feedback"
          >
            {english
              ? errors.username.type === 'too_small'
                ? usernameHint
                : 'Use 4–16 Chinese characters, letters, digits, _ or -.'
              : errors.username.message}
          </p>
        )}
      </div>
      <div className="login-field">
        <div className="relative">
          <LockKeyhole aria-hidden="true" className="login-field-icon" />
          <Input
            {...register('password')}
            data-testid="login-password"
            readOnly={isSubmitting}
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            aria-label={english ? 'Password' : '密码'}
            placeholder={passwordHint}
            className="h-10 px-10 shadow-none dark:bg-transparent"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password && 'password-error'}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            data-testid="login-password-toggle"
            aria-label={
              visible
                ? english
                  ? 'Hide password'
                  : '隐藏密码'
                : english
                  ? 'Show password'
                  : '显示密码'
            }
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className="absolute top-1 right-1 text-foreground"
          >
            {visible ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </Button>
        </div>
        {errors.password && (
          <p
            id="password-error"
            data-testid="login-password-error"
            role="alert"
            className="login-feedback"
          >
            {english
              ? errors.password.type === 'too_small'
                ? passwordHint
                : 'Use 6–18 letters, digits or underscores.'
              : errors.password.message}
          </p>
        )}
        {errors.root && errors.root.type !== 'profile' && (
          <p role="alert" data-testid="login-auth-error" className="login-feedback">
            {errors.root.type === 'credentials'
              ? english
                ? 'Incorrect username or password'
                : '用户名或密码错误'
              : english
                ? 'Unable to sign in. Please try again.'
                : '登录失败，请稍后重试'}
          </p>
        )}
        {errors.root?.type === 'profile' && (
          <p role="alert" data-testid="login-profile-error" className="login-feedback">
            {english
              ? 'Could not load your profile. Please try again.'
              : '获取用户资料失败，请重新登录'}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between">
        <Label className="cursor-pointer font-normal">
          <Checkbox
            data-testid="login-remember-me"
            disabled={isSubmitting}
            checked={remember}
            onCheckedChange={(value) => setRemember(value === true)}
            className="border-muted-foreground"
          />
          {english ? 'Remember me' : '记住我'}
        </Label>
        <Link
          data-testid="login-reset-pwd"
          disabled={isSubmitting}
          to={`/login/${resetView.path}`}
          search={search}
          className="rounded-sm text-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2"
        >
          {english ? 'Forgot password?' : '忘记密码？'}
        </Link>
      </div>
      <Button
        data-testid="login-submit"
        type="submit"
        className="mt-6 h-10 w-full rounded-full text-base font-medium"
        disabled={isSubmitting}
      >
        {isSubmitting && <LoaderCircle className="motion-safe:animate-spin" />}
        {english ? 'Sign in' : '确认'}
      </Button>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <Button
          asChild
          variant="outline"
          className="rounded-full border-border shadow-none dark:bg-transparent"
        >
          <Link
            data-testid="login-code-login"
            disabled={isSubmitting}
            to={`/login/${code.path}`}
            search={search}
          >
            {english ? code.en : code.zh}
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="rounded-full border-border shadow-none dark:bg-transparent"
        >
          <Link
            data-testid="login-register"
            disabled={isSubmitting}
            to={`/login/${registerView.path}`}
            search={search}
          >
            {english ? registerView.en : registerView.zh}
          </Link>
        </Button>
      </div>
      <div data-testid="login-other-accounts" className="mt-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-sm text-muted-foreground">
          {english ? 'Other accounts' : '其他账号登录'}
        </span>
        <Separator className="flex-1" />
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {demoAccounts.map(({ role, username, password }) => {
          const { Icon, zh, en, testId } = roleLabels[role]
          return (
            <Button
              key={role}
              type="button"
              data-testid={testId}
              disabled={isSubmitting}
              variant="secondary"
              size="sm"
              className="h-9 rounded-full px-1 text-xs has-[>svg]:px-1 sm:text-sm"
              onClick={() => {
                setVisible(false)
                reset({ username, password })
                void submit()
              }}
            >
              <Icon className="hidden sm:block" />
              {english ? en : zh}
            </Button>
          )
        })}
      </div>
    </form>
  )
}

export function Logout() {
  const [open, setOpen] = useState(false)
  const english = useLoginStore((state) => state.english)
  const logout = () => {
    toast.dismiss('login-welcome')
    clearSession()
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button data-testid="logout-button" variant="ghost">
          <LogOut />
          {english ? 'Sign out' : '退出登录'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        data-testid="logout-confirm-dialog"
        className="soybean-ui border-border text-foreground"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{english ? 'Sign out?' : '确认退出登录吗？'}</AlertDialogTitle>
          <AlertDialogDescription>
            {english ? 'You’ll return to the login page.' : '退出后将返回登录页。'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="logout-cancel" className="border-border">
            {english ? 'Cancel' : '取消'}
          </AlertDialogCancel>
          <AlertDialogAction data-testid="logout-confirm" onClick={logout}>
            {english ? 'Sign out' : '确认'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
