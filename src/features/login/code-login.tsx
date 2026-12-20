import { Link, useSearch } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLoginStore, validateCaptchaPhone, validateCodeLogin } from './logic'

export function CodeLogin() {
  const english = useLoginStore((state) => state.english)
  const search = useSearch({ from: '/login' })
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [errors, setErrors] = useState<ReturnType<typeof validateCodeLogin>>({})
  const [sending, setSending] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const waitTimer = useRef<number | undefined>(undefined)
  const countdownTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => {
      window.clearTimeout(waitTimer.current)
      window.clearInterval(countdownTimer.current)
      toast.dismiss('code-login-send-success')
      toast.dismiss('code-login-submit-success')
    }
  }, [])

  function startCountdown() {
    let remaining = 10
    setSeconds(remaining)
    countdownTimer.current = window.setInterval(() => {
      remaining -= 1
      setSeconds(remaining)
      if (remaining === 0) {
        window.clearInterval(countdownTimer.current)
        countdownTimer.current = undefined
      }
    }, 1000)
  }

  function sendCode() {
    if (waitTimer.current !== undefined || countdownTimer.current !== undefined) return
    const error = validateCaptchaPhone(phone)
    if (error) {
      setErrors((current) => ({ ...current, phone: error }))
      return
    }

    setSending(true)
    waitTimer.current = window.setTimeout(() => {
      toast.success(
        <span data-testid="code-login-send-success">
          {english ? 'Verification code sent (Mock)' : '验证码发送成功（Mock）'}
        </span>,
        { id: 'code-login-send-success' },
      )
      startCountdown()
      waitTimer.current = undefined
      setSending(false)
    }, 500)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateCodeLogin({ phone, code })
    setErrors(nextErrors)
    if (nextErrors.phone || nextErrors.code) return

    toast.success(
      <span data-testid="code-login-submit-success">
        {english ? 'Verification passed' : '验证成功'}
      </span>,
      { id: 'code-login-submit-success' },
    )
  }

  const phoneHint = english ? 'Enter your phone number' : '请输入手机号'
  const codeHint = english ? 'Enter code' : '请输入验证码'
  const sendLabel = english ? 'Get code' : '获取验证码'
  const resendLabel = english ? `Resend in ${seconds}s` : `${seconds}秒后重新获取`

  return (
    <form data-testid="code-login-form" noValidate onSubmit={submit}>
      <div className="login-field has-[.login-feedback]:pb-2">
        <Input
          data-testid="code-login-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder={phoneHint}
          aria-label={phoneHint}
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone && 'code-login-phone-error'}
          className="h-10 shadow-none dark:bg-transparent"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value)
            if (errors.phone) setErrors((current) => ({ ...current, phone: undefined }))
          }}
        />
        {errors.phone && (
          <p
            id="code-login-phone-error"
            data-testid="code-login-phone-error"
            role="alert"
            className="login-feedback"
          >
            {errors.phone === 'required'
              ? phoneHint
              : english
                ? 'Invalid phone number'
                : '手机号格式不正确'}
          </p>
        )}
      </div>
      <div className="login-field">
        <div className="flex items-center gap-4">
          <Input
            data-testid="code-login-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={codeHint}
            aria-label={codeHint}
            aria-invalid={!!errors.code}
            aria-describedby={errors.code && 'code-login-code-error'}
            className="h-10 flex-1 shadow-none dark:bg-transparent"
            value={code}
            onChange={(event) => {
              setCode(event.target.value)
              if (errors.code) setErrors((current) => ({ ...current, code: undefined }))
            }}
          />
          <Button
            data-testid="code-login-send"
            type="button"
            variant="outline"
            className="h-10 w-32 border-border px-2 tabular-nums shadow-none disabled:text-muted-foreground disabled:opacity-100 dark:bg-transparent"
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
        </div>
        {errors.code && (
          <p
            id="code-login-code-error"
            data-testid="code-login-code-error"
            role="alert"
            className="login-feedback"
          >
            {errors.code === 'required'
              ? codeHint
              : english
                ? 'Enter a six-digit code'
                : '验证码格式不正确，请输入 6 位数字'}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-4.5">
        <Button
          data-testid="code-login-submit"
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
          <Link data-testid="code-login-back" to="/login" search={search}>
            <span data-testid="login-back-pwd">{english ? 'Back' : '返回'}</span>
          </Link>
        </Button>
      </div>
    </form>
  )
}
