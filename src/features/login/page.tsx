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
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react'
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
  validateCaptchaPhone,
  validateRegisterForm,
  validateResetPassword,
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
  return (
    <>
      <h2 data-testid="login-subtitle" className="mb-4 text-lg font-semibold">
        {english ? view.en : view.zh}
      </h2>
      {view.path === loginViews.code.path ? (
        <CodeLogin />
      ) : view.path === loginViews.register.path ? (
        <RegisterForm />
      ) : view.path === loginViews.reset.path ? (
        <ResetPassword />
      ) : (
        <PasswordLogin />
      )}
    </>
  )
}

function RegisterCodeButton({ phone, onCheck }: { phone: string; onCheck: () => void }) {
  const english = useLoginStore((state) => state.english)
  const [wait, setWait] = useState<number | 'sending'>(0)

  useEffect(() => {
    if (wait === 0) return
    const timer = window.setTimeout(
      () => {
        if (wait === 'sending') {
          toast.success(
            useLoginStore.getState().english
              ? 'Verification code sent (Mock)'
              : '验证码发送成功（Mock）',
            { id: 'register-send-success' },
          )
          setWait(10)
        } else {
          setWait(wait - 1)
        }
      },
      wait === 'sending' ? 500 : 1000,
    )
    return () => window.clearTimeout(timer)
  }, [wait])

  function sendCode() {
    onCheck()
    if (wait === 0 && !validateCaptchaPhone(phone)) setWait('sending')
  }

  return (
    <Button
      data-testid="register-send-code"
      type="button"
      variant="outline"
      className="h-10 w-32 border-border px-2 tabular-nums shadow-none disabled:text-muted-foreground disabled:opacity-100 dark:bg-transparent"
      disabled={wait !== 0}
      aria-busy={wait === 'sending'}
      onClick={sendCode}
    >
      {wait === 'sending' ? (
        <>
          <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
          {english ? 'Sending' : '发送中'}
        </>
      ) : wait > 0 ? (
        english ? (
          `Resend in ${wait}s`
        ) : (
          `${wait}秒后重新获取`
        )
      ) : english ? (
        'Get code'
      ) : (
        '获取验证码'
      )}
    </Button>
  )
}

const registerMessages = {
  zh: {
    phone: { required: '请输入手机号', invalid: '手机号格式不正确' },
    code: { required: '请输入验证码', invalid: '验证码格式不正确，请输入 6 位数字' },
    password: {
      label: '密码',
      placeholder: '请输入密码',
      required: '请输入密码',
      invalid: '密码须为 6–18 位字母、数字或下划线',
    },
    confirmPassword: {
      label: '确认密码',
      placeholder: '请再次输入密码',
      required: '请输入确认密码',
      mismatch: '两次输入的密码不一致',
    },
    show: '显示',
    hide: '隐藏',
    success: '注册成功',
  },
  en: {
    phone: { required: 'Enter your phone number', invalid: 'Invalid phone number' },
    code: { required: 'Enter code', invalid: 'Enter a six-digit code' },
    password: {
      label: 'Password',
      placeholder: 'Enter your password',
      required: 'Enter your password',
      invalid: 'Use 6–18 letters, digits or underscores.',
    },
    confirmPassword: {
      label: 'Confirm password',
      placeholder: 'Re-enter your password',
      required: 'Confirm your password',
      mismatch: 'Passwords do not match',
    },
    show: 'Show ',
    hide: 'Hide ',
    success: 'Registration successful',
  },
}

function RegisterPasswordField({
  name,
  value,
  onChange,
  error,
}: {
  name: 'password' | 'confirmPassword'
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  const [visible, setVisible] = useState(false)
  const english = useLoginStore((state) => state.english)
  const confirm = name === 'confirmPassword'
  const messages = english ? registerMessages.en : registerMessages.zh
  const { label, placeholder } = messages[name]
  const action = visible ? messages.hide : messages.show
  const errorId = confirm ? 'register-confirm-password-error' : 'register-password-error'

  return (
    <div className="login-field has-[.login-feedback]:pb-2">
      <div className="relative">
        <Input
          data-testid={confirm ? 'register-confirm-password' : 'register-password'}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={!!error}
          aria-describedby={error && errorId}
          className="h-10 pr-10 shadow-none dark:bg-transparent"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <Button
          data-testid={confirm ? 'register-confirm-password-toggle' : 'register-password-toggle'}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={action + label.toLowerCase()}
          aria-pressed={visible}
          className="absolute top-1 right-1 text-foreground"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
        </Button>
      </div>
      {error && (
        <p id={errorId} data-testid={errorId} role="alert" className="login-feedback">
          {error}
        </p>
      )}
    </div>
  )
}

function RegisterForm() {
  const english = useLoginStore((state) => state.english)
  const search = useSearch({ from: '/login' })
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [phoneChecked, setPhoneChecked] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const errors = validateRegisterForm({ phone, code, password, confirmPassword })
  const phoneError = (submitted || phoneChecked) && errors.phone
  const codeError = submitted && errors.code
  const passwordError = submitted && errors.password
  const confirmError = (submitted || confirmPassword !== '') && errors.confirmPassword
  const messages = english ? registerMessages.en : registerMessages.zh

  useEffect(() => {
    return () => {
      toast.dismiss('register-send-success')
      toast.dismiss('register-success')
    }
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length) return
    toast.success(<span data-testid="register-success">{messages.success}</span>, {
      id: 'register-success',
    })
  }

  return (
    <form data-testid="register-form" noValidate onSubmit={submit}>
      <div className="login-field has-[.login-feedback]:pb-2">
        <Input
          data-testid="register-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder={messages.phone.required}
          aria-label={messages.phone.required}
          aria-invalid={!!phoneError}
          aria-describedby={phoneError ? 'register-phone-error' : undefined}
          className="h-10 shadow-none dark:bg-transparent"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        {phoneError && (
          <p
            id="register-phone-error"
            data-testid="register-phone-error"
            role="alert"
            className="login-feedback"
          >
            {messages.phone[phoneError]}
          </p>
        )}
      </div>
      <div className="login-field has-[.login-feedback]:pb-2">
        <div className="flex items-center gap-4">
          <Input
            data-testid="register-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={messages.code.required}
            aria-label={messages.code.required}
            aria-invalid={!!codeError}
            aria-describedby={codeError ? 'register-code-error' : undefined}
            className="h-10 flex-1 shadow-none dark:bg-transparent"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <RegisterCodeButton phone={phone} onCheck={() => setPhoneChecked(true)} />
        </div>
        {codeError && (
          <p
            id="register-code-error"
            data-testid="register-code-error"
            role="alert"
            className="login-feedback"
          >
            {messages.code[codeError]}
          </p>
        )}
      </div>
      <RegisterPasswordField
        name="password"
        value={password}
        onChange={setPassword}
        error={passwordError ? messages.password[passwordError] : undefined}
      />
      <RegisterPasswordField
        name="confirmPassword"
        value={confirmPassword}
        onChange={setConfirmPassword}
        error={confirmError ? messages.confirmPassword[confirmError] : undefined}
      />
      <div className="flex flex-col gap-4.5">
        <Button
          data-testid="register-submit"
          type="submit"
          className="h-10 w-full rounded-full text-base dark:bg-sidebar-primary dark:text-white dark:hover:bg-sidebar-primary/90"
        >
          {english ? 'Confirm' : '确认'}
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-10 w-full rounded-full border-border text-base shadow-none dark:bg-transparent"
        >
          <Link data-testid="register-back" to={passwordPath} search={search}>
            <span data-testid="login-back-pwd">{english ? 'Back' : '返回'}</span>
          </Link>
        </Button>
      </div>
    </form>
  )
}

function ResetCodeButton({ checkPhone }: { checkPhone: () => boolean }) {
  const english = useLoginStore((state) => state.english)
  const [sending, setSending] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const pending = useRef<number | undefined>(undefined)
  const countdown = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => {
      window.clearTimeout(pending.current)
      window.clearInterval(countdown.current)
      toast.dismiss('reset-pwd-sent')
    }
  }, [])

  function sendCode() {
    if (pending.current !== undefined || countdown.current !== undefined || !checkPhone()) return
    setSending(true)
    pending.current = window.setTimeout(() => {
      pending.current = undefined
      setSending(false)
      toast.success(english ? 'Code sent (Mock)' : '验证码发送成功（模拟）', {
        id: 'reset-pwd-sent',
      })
      let remaining = 10
      setSeconds(remaining)
      countdown.current = window.setInterval(() => {
        remaining -= 1
        setSeconds(remaining)
        if (remaining === 0) {
          window.clearInterval(countdown.current)
          countdown.current = undefined
        }
      }, 1000)
    }, 500)
  }

  const sendLabel = english ? 'Get code' : '获取验证码'
  const resendLabel = english ? `Resend in ${seconds}s` : `${seconds}秒后重新获取`
  return (
    <Button
      data-testid="reset-pwd-send-code"
      type="button"
      variant="outline"
      className="h-10 w-32 shrink-0 border-border px-2 tabular-nums shadow-none disabled:text-muted-foreground disabled:opacity-100 dark:bg-transparent"
      disabled={sending || seconds > 0}
      aria-busy={sending}
      onClick={sendCode}
    >
      {sending ? (
        <>
          <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
          {english ? 'Sending' : '发送中'}
        </>
      ) : seconds > 0 ? (
        resendLabel
      ) : (
        sendLabel
      )}
    </Button>
  )
}

function ResetPasswordInput(props: ComponentProps<typeof Input>) {
  const english = useLoginStore((state) => state.english)
  const [visible, setVisible] = useState(false)
  const confirmation = props.name === 'confirmPassword'
  const label = english
    ? `${visible ? 'Hide' : 'Show'} ${confirmation ? 'password confirmation' : 'new password'}`
    : `${visible ? '隐藏' : '显示'}${confirmation ? '确认密码' : '新密码'}`

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        autoComplete="new-password"
        className="h-10 pr-10 shadow-none dark:bg-transparent"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
        className="absolute top-1 right-1 text-foreground"
      >
        {visible ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
      </Button>
    </div>
  )
}

type ResetValues = Parameters<typeof validateResetPassword>[0]

function ResetPassword() {
  const english = useLoginStore((state) => state.english)
  const search = useSearch({ from: '/login' })
  const router = useRouter()
  const [values, setValues] = useState<ResetValues>({
    phone: '',
    code: '',
    password: '',
    confirmPassword: '',
  })
  const [phoneChecked, setPhoneChecked] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const errors = validateResetPassword(values, 'submit')

  function checkPhone() {
    setPhoneChecked(true)
    return !validateResetPassword(values, 'sendCode').phone
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length) return

    toast.success(
      <span data-testid="reset-pwd-success">
        {english
          ? 'Password reset simulated. Your actual password is unchanged.'
          : '模拟重置成功，实际密码未更改'}
      </span>,
      { id: 'reset-pwd-success' },
    )
    void router.navigate({ to: passwordPath, search, replace: true })
  }

  function field(name: keyof ResetValues, hint: string, errorId: string, invalidHint: string) {
    const showError =
      submitted ||
      (name === 'phone' && phoneChecked) ||
      (name === 'confirmPassword' && values.confirmPassword !== '')
    const error = showError && errors[name]
    return {
      props: {
        name,
        value: values[name],
        onChange: (event: FormEvent<HTMLInputElement>) => {
          const value = event.currentTarget.value
          setValues((current) => ({ ...current, [name]: value }))
        },
        required: true,
        placeholder: hint,
        'aria-label': hint,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      },
      feedback: error && (
        <p id={errorId} data-testid={errorId} role="alert" className="login-feedback">
          {error === 'required' ? hint : invalidHint}
        </p>
      ),
    }
  }

  const phone = field(
    'phone',
    english ? 'Enter your phone number' : '请输入手机号',
    'reset-pwd-phone-error',
    english ? 'Invalid phone number' : '手机号格式不正确',
  )
  const code = field(
    'code',
    english ? 'Enter code' : '请输入验证码',
    'reset-pwd-code-error',
    english ? 'Enter a six-digit code' : '请输入 6 位数字验证码',
  )
  const password = field(
    'password',
    english ? 'Enter a new password' : '请输入新密码',
    'reset-pwd-password-error',
    english ? 'Use 6–18 letters, digits or underscores.' : '密码须为 6–18 位字母、数字或下划线',
  )
  const confirmPassword = field(
    'confirmPassword',
    english ? 'Confirm your new password' : '请确认新密码',
    'reset-pwd-confirm-password-error',
    english ? 'Passwords do not match' : '两次输入的密码不一致',
  )

  return (
    <form data-testid="reset-pwd-form" noValidate onSubmit={submit}>
      <div className="login-field has-[.login-feedback]:pb-2">
        <Input
          {...phone.props}
          data-testid="reset-pwd-phone"
          type="tel"
          autoComplete="tel"
          className="h-10 shadow-none dark:bg-transparent"
        />
        {phone.feedback}
      </div>
      <div className="login-field has-[.login-feedback]:pb-2">
        <div data-testid="reset-pwd-code-row" className="flex items-center gap-3 sm:gap-4">
          <Input
            {...code.props}
            data-testid="reset-pwd-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            className="h-10 min-w-0 flex-1 shadow-none dark:bg-transparent"
          />
          <ResetCodeButton checkPhone={checkPhone} />
        </div>
        {code.feedback}
      </div>
      <div className="login-field has-[.login-feedback]:pb-2">
        <ResetPasswordInput {...password.props} data-testid="reset-pwd-password" />
        {password.feedback}
      </div>
      <div className="login-field has-[.login-feedback]:pb-2">
        <ResetPasswordInput {...confirmPassword.props} data-testid="reset-pwd-confirm-password" />
        {confirmPassword.feedback}
      </div>
      <div className="flex flex-col gap-4.5">
        <Button
          data-testid="reset-pwd-submit"
          type="submit"
          className="h-10 w-full rounded-full text-base dark:bg-sidebar-primary dark:text-white dark:hover:bg-sidebar-primary/90"
        >
          {english ? 'Confirm' : '确认'}
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-10 w-full rounded-full border-border text-base shadow-none dark:bg-transparent"
        >
          <Link data-testid="reset-pwd-back" to={passwordPath} search={search}>
            <span data-testid="login-back-pwd">{english ? 'Back' : '返回'}</span>
          </Link>
        </Button>
      </div>
    </form>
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
          data-testid="login-forgot-password"
          disabled={isSubmitting}
          to={`/login/${resetView.path}`}
          search={search}
          className="rounded-sm text-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2"
        >
          <span data-testid="login-reset-pwd">{english ? 'Forgot password?' : '忘记密码？'}</span>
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
            <span data-testid="login-register-entry">
              {english ? registerView.en : registerView.zh}
            </span>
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
