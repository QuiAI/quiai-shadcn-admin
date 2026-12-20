import { Link } from '@tanstack/react-router'
import { FileQuestion, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ErrorPage({ code, english }: { code: 403 | 404; english: boolean }) {
  const forbidden = code === 403
  const Icon = forbidden ? ShieldAlert : FileQuestion
  const message = forbidden
    ? english
      ? 'Your account does not have access to this page.'
      : '当前账号无权访问此页面。'
    : english
      ? 'This page could not be found.'
      : '找不到此页面，请检查访问地址。'
  return (
    <section
      data-testid={forbidden ? 'error-403' : 'error-404'}
      className="grid justify-items-center gap-4 py-20 text-center"
    >
      <Icon className="size-14 text-primary" aria-hidden="true" />
      <h1 className="text-5xl font-semibold">{code}</h1>
      <p className="text-muted-foreground">{message}</p>
      <Button asChild>
        <Link to="/home">{english ? 'Back to home' : '返回首页'}</Link>
      </Button>
    </section>
  )
}
