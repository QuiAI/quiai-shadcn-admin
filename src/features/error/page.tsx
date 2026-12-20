import { Link } from '@tanstack/react-router'
import { FileQuestion, Hand, LockKeyhole, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import '@/styles/error.css'

const errorTypes = { 403: 'no-permission', 404: 'not-found' } as const

function NoPermissionIllustration() {
  return (
    <div className="permission-scene" data-testid="error-403-illustration">
      <div className="permission-door">
        <h1 data-testid="error-403-code">403</h1>
        <LockKeyhole aria-hidden="true" />
        <span className="permission-tape" aria-hidden="true" />
      </div>
      <div className="permission-plant" aria-hidden="true">
        <span />
      </div>
      <div className="permission-guard" aria-hidden="true">
        <span className="guard-sign">FORBIDDEN</span>
        <span className="guard-legs" />
        <span className="guard-shirt">
          <Shield />
        </span>
        <span className="guard-head" />
        <span className="guard-arm">
          <Hand />
        </span>
      </div>
    </div>
  )
}

export function ErrorPage({ code, english }: { code: 403 | 404; english: boolean }) {
  const type = errorTypes[code]
  const homeLabel = english ? 'Back to home' : '返回首页'

  if (type === 'not-found') {
    return (
      <section
        data-testid="error-404"
        data-error-type={type}
        className="grid justify-items-center gap-4 py-20 text-center"
      >
        <FileQuestion className="size-14 text-primary" aria-hidden="true" />
        <h1 className="text-5xl font-semibold">{code}</h1>
        <p className="text-muted-foreground">
          {english ? 'This page could not be found.' : '找不到此页面，请检查访问地址。'}
        </p>
        <Button asChild>
          <Link to="/home">{homeLabel}</Link>
        </Button>
      </section>
    )
  }

  return (
    <section data-testid="error-403" data-error-type={type} className="soybean-ui h-full">
      <div className="permission-page" data-testid="error-403-page">
        <NoPermissionIllustration />
        <p className="mb-6 text-base text-foreground" data-testid="error-403-description">
          {english
            ? 'Your account does not have access to this page.'
            : '权限不足，当前账号无权访问此页面。'}
        </p>
        <Button asChild>
          <Link to="/" replace data-testid="error-403-back-home">
            {homeLabel}
          </Link>
        </Button>
      </div>
    </section>
  )
}
