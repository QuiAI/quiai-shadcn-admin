import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Link, Outlet, useRouteContext, useRouter, useSearch } from '@tanstack/react-router'
import {
  ChevronDown,
  Crown,
  Eye,
  EyeOff,
  Languages,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
  UserPlus,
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
import { cn } from '@/sdk'
import {
  clearSession,
  defaultAccount,
  demoAccounts,
  login,
  loginSchema,
  useLoginStore,
  type Credentials,
} from './logic'

function LoginTools() {
  const { dark, english } = useLoginStore()
  const themeLabel = dark
    ? english
      ? 'Light mode'
      : '浅色模式'
    : english
      ? 'Dark mode'
      : '暗色模式'

  return (
    <div className="flex items-center gap-2 self-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            data-testid="login-language-switch"
            variant="ghost"
            aria-label={english ? 'Language' : '切换语言'}
          >
            <Languages />
            {english ? 'English' : '中文'}
            <ChevronDown className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className={cn(
            'border-border',
            dark && 'border-background/20 bg-primary text-primary-foreground',
          )}
        >
          <DropdownMenuRadioGroup
            value={english ? 'en' : 'zh'}
            onValueChange={(value) => useLoginStore.setState({ english: value === 'en' })}
          >
            <DropdownMenuRadioItem value="zh">中文</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Separator orientation="vertical" className="bg-current/20 data-[orientation=vertical]:h-4" />
      <Button
        data-testid="login-theme-toggle"
        variant="ghost"
        size="icon"
        title={themeLabel}
        aria-label={themeLabel}
        aria-pressed={dark}
        onClick={() => useLoginStore.setState({ dark: !dark })}
      >
        {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </Button>
    </div>
  )
}

export function LoginShell() {
  const { dark, english } = useLoginStore()
  return (
    <main
      data-testid="login-shell"
      data-theme={dark ? 'dark' : 'light'}
      className={cn(
        'relative isolate flex min-h-dvh flex-col overflow-hidden p-4 sm:px-8 sm:py-6',
        dark
          ? 'bg-foreground text-primary-foreground scheme-dark [--color-ring:var(--color-primary-foreground)]'
          : 'bg-muted text-foreground scheme-light',
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden text-current/5"
      >
        <div className="absolute -top-1/3 -left-1/4 h-full w-2/3 rotate-45 rounded-full bg-[repeating-radial-gradient(closest-side,currentColor_0_1px,transparent_1px_20px)]" />
        <div className="absolute -right-1/3 -bottom-1/2 h-full w-4/5 -rotate-45 rounded-full bg-[repeating-radial-gradient(closest-side,currentColor_0_1px,transparent_1px_20px)]" />
      </div>
      <LoginTools />
      <div className="mx-auto my-auto w-full max-w-md pt-6 pb-12 sm:pb-16">
        <div className="mb-7 flex items-center justify-center gap-3">
          <span
            data-testid="login-logo"
            className={cn(
              'grid size-11 place-items-center rounded-2xl shadow-sm',
              dark ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground',
            )}
          >
            <Sprout className="size-7" aria-hidden="true" />
          </span>
          <h1
            data-testid="login-title"
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {english ? 'Soybean Admin' : 'Soybean 管理系统'}
          </h1>
        </div>
        <Outlet />
      </div>
    </main>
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

export function PasswordLogin() {
  const { dark, english, username } = useLoginStore()
  const [remember, setRemember] = useState(Boolean(username))
  const [visible, setVisible] = useState(false)
  const { redirect } = useSearch({ from: '/login' })
  const { destination } = useRouteContext({ from: '/login' })
  const router = useRouter()
  const queryClient = useQueryClient()
  const demo = !import.meta.env.VITE_API_BASE
  const {
    register,
    reset,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: username || (demo ? defaultAccount.username : ''),
      password: demo ? defaultAccount.password : '',
    },
  })

  const submit = handleSubmit(async (credentials) => {
    let result
    try {
      result = await login(credentials, remember, destination)
    } catch {
      setError('root', { type: 'network' })
      return
    }
    if (!result) {
      setError('root', { type: 'credentials' })
      return
    }
    if (result.switched) {
      queryClient.clear()
      router.clearCache()
    }
    toast.success(
      <span data-testid="login-welcome">
        {english ? 'Welcome back, ' : '欢迎回来，'}
        {result.username}
      </span>,
      { id: 'login-welcome' },
    )
    await router.navigate({ href: result.destination, replace: true })
  })

  const inputStyle = cn(
    'h-11 pl-10',
    dark
      ? 'border-primary-foreground/30 bg-foreground text-primary-foreground placeholder:text-primary-foreground/65 focus-visible:ring-primary-foreground/40 dark:bg-foreground'
      : 'dark:bg-transparent',
  )
  const outlineStyle = cn(
    'h-10 border-border',
    dark
      ? 'border-primary-foreground/30 bg-transparent hover:bg-primary-foreground/10 hover:text-primary-foreground dark:border-primary-foreground/30 dark:bg-transparent dark:hover:bg-primary-foreground/10'
      : 'dark:bg-background dark:hover:bg-accent',
  )
  const usernameHint = english ? 'Enter your username' : '请输入用户名'
  const passwordHint = english ? 'Enter your password' : '请输入密码'

  return (
    <Card
      data-testid="login-password-card"
      className={cn(
        'gap-5 rounded-2xl border-border py-7 shadow-xl shadow-foreground/5 sm:py-8',
        dark && 'border-primary-foreground/15 bg-primary text-primary-foreground',
      )}
    >
      <CardHeader className="block px-5 sm:px-8">
        <h2 className="text-xl font-semibold">{english ? 'Password login' : '密码登录'}</h2>
      </CardHeader>
      <CardContent className="space-y-5 px-5 sm:px-8">
        <form noValidate onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">{english ? 'Username' : '用户名'}</Label>
            <div className="relative">
              <UserRound
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 left-3.5 size-4 opacity-60"
              />
              <Input
                {...register('username')}
                id="username"
                data-testid="login-username"
                autoComplete="username"
                placeholder={usernameHint}
                className={inputStyle}
                aria-invalid={!!errors.username}
                aria-describedby={errors.username && 'username-error'}
              />
            </div>
            {errors.username && (
              <p
                id="username-error"
                data-testid="login-username-error"
                role="alert"
                className="border-s-2 border-destructive ps-2 text-sm font-medium"
              >
                {usernameHint}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{english ? 'Password' : '密码'}</Label>
            <div className="relative">
              <LockKeyhole
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 left-3.5 size-4 opacity-60"
              />
              <Input
                {...register('password')}
                id="password"
                data-testid="login-password"
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={passwordHint}
                className={cn(inputStyle, 'pr-12')}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password && 'password-error'}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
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
                className={cn(
                  'absolute top-1 right-1',
                  dark
                    ? 'text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:hover:bg-primary-foreground/10'
                    : 'text-foreground',
                )}
              >
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
            {errors.password && (
              <p
                id="password-error"
                data-testid="login-password-error"
                role="alert"
                className="border-s-2 border-destructive ps-2 text-sm font-medium"
              >
                {passwordHint}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between">
            <Label className="cursor-pointer font-normal">
              <Checkbox
                data-testid="login-remember-me"
                checked={remember}
                onCheckedChange={(value) => setRemember(value === true)}
                className={cn(
                  'border-muted-foreground',
                  dark && 'data-[state=checked]:border-primary-foreground',
                )}
              />
              {english ? 'Remember me' : '记住我'}
            </Label>
            <Link
              data-testid="login-forgot-password"
              to="/login/reset-pwd"
              search={{ redirect }}
              className="rounded-sm text-sm underline-offset-4 hover:underline focus-visible:ring-2"
            >
              {english ? 'Forgot password?' : '忘记密码？'}
            </Link>
          </div>
          {errors.root && (
            <p
              role="alert"
              data-testid="login-error"
              className="border-s-2 border-destructive ps-2 text-sm font-medium"
            >
              {errors.root.type === 'credentials'
                ? english
                  ? 'Incorrect username or password'
                  : '用户名或密码错误'
                : english
                  ? 'Unable to sign in. Please try again.'
                  : '登录失败，请稍后重试'}
            </p>
          )}
          <Button
            data-testid="login-submit"
            type="submit"
            className={cn(
              'h-11 w-full text-base font-semibold',
              dark && 'bg-primary-foreground text-foreground hover:bg-primary-foreground/90',
            )}
            disabled={isSubmitting}
          >
            {isSubmitting && <LoaderCircle className="motion-safe:animate-spin" />}
            {english ? 'Sign in' : '确认'}
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="outline" className={outlineStyle}>
              <Link data-testid="login-code-login" to="/login/code-login" search={{ redirect }}>
                <MessageSquareText />
                {english ? 'Code login' : '验证码登录'}
              </Link>
            </Button>
            <Button asChild variant="outline" className={outlineStyle}>
              <Link data-testid="login-register" to="/login/register" search={{ redirect }}>
                <UserPlus />
                {english ? 'Register' : '注册账号'}
              </Link>
            </Button>
          </div>
        </form>
        <div data-testid="login-other-accounts" className="flex items-center gap-3 pt-1">
          <Separator className="flex-1 bg-current/15" />
          <span className="text-xs opacity-70">{english ? 'Other accounts' : '其他账号登录'}</span>
          <Separator className="flex-1 bg-current/15" />
        </div>
        <div className="flex flex-wrap gap-2">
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
                className={cn(
                  'h-9 grow px-2',
                  dark &&
                    'bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20',
                )}
                onClick={() => {
                  setVisible(false)
                  reset({ username, password })
                }}
              >
                <Icon />
                {english ? en : zh}
              </Button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

const entries = {
  'reset-pwd': {
    testId: 'login-reset-pwd-page',
    zh: '重置密码',
    en: 'Reset password',
    hint: '演示账号使用固定密码。返回密码登录后，选择任一身份即可自动填入账号和密码。',
    hintEn:
      'Demo passwords are fixed. Return to password login and choose a role to fill in its credentials.',
  },
  'code-login': {
    testId: 'login-code-login-page',
    zh: '验证码登录',
    en: 'Code login',
    hint: '演示环境不发送验证码。请返回密码登录，使用演示账号登录。',
    hintEn:
      'Verification codes are unavailable in this demo. Sign in with a demo password instead.',
  },
  register: {
    testId: 'login-register-page',
    zh: '注册账号',
    en: 'Register',
    hint: '体验系统无需注册。返回密码登录后，可选择超级管理员、管理员或普通用户。',
    hintEn:
      'No registration is needed. Return to password login to choose a super admin, admin or user account.',
  },
}

export function LoginEntry({ entry }: { entry: keyof typeof entries }) {
  const { dark, english } = useLoginStore()
  const search = useSearch({ from: '/login' })
  const content = entries[entry]
  return (
    <Card
      data-testid={content.testId}
      className={cn(
        'border-border p-6',
        dark && 'border-primary-foreground/15 bg-primary text-primary-foreground',
      )}
    >
      <h2 className="text-xl font-semibold">{english ? content.en : content.zh}</h2>
      <p className="text-sm leading-relaxed opacity-80">
        {english ? content.hintEn : content.hint}
      </p>
      <Button asChild variant="secondary">
        <Link to="/login/pwd-login" search={search}>
          {english ? 'Back to password login' : '返回密码登录'}
        </Link>
      </Button>
    </Card>
  )
}

export function Logout() {
  const [open, setOpen] = useState(false)
  const { dark, english } = useLoginStore()
  const logout = () => {
    toast.dismiss('login-welcome')
    clearSession()
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button data-testid="logout-trigger" variant="ghost">
          <LogOut />
          {english ? 'Sign out' : '退出登录'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        data-testid="logout-dialog"
        className={cn(
          'border-border',
          dark && 'border-primary-foreground/20 bg-primary text-primary-foreground',
        )}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{english ? 'Sign out?' : '确认退出登录吗？'}</AlertDialogTitle>
          <AlertDialogDescription className={dark ? 'text-primary-foreground/75' : undefined}>
            {english ? 'You’ll return to the login page.' : '退出后将返回登录页。'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            data-testid="logout-cancel"
            className={cn(
              'border-border',
              dark && 'border-primary-foreground/30 bg-transparent dark:bg-transparent',
            )}
          >
            {english ? 'Cancel' : '取消'}
          </AlertDialogCancel>
          <AlertDialogAction
            data-testid="logout-confirm"
            onClick={logout}
            className={
              dark
                ? 'bg-primary-foreground text-foreground hover:bg-primary-foreground/90'
                : undefined
            }
          >
            {english ? 'Sign out' : '确认'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
