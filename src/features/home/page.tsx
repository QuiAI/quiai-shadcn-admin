import { ShieldCheck, Sprout } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { cn, useAuthStore, type PermissionCode } from '@/sdk'

const permissionLabels: Record<PermissionCode, [string, string]> = {
  'admin:all': ['全部权限', 'Full access'],
  'order:read': ['查看订单', 'View orders'],
  'order:write': ['编辑订单', 'Edit orders'],
  'order:delete': ['删除订单', 'Delete orders'],
}

interface HomeProps {
  username: string
  role: string
  english: boolean
  dark: boolean
  children: ReactNode
}

export function HomePage({ username, role, english, dark, children }: HomeProps) {
  const permissions = useAuthStore((state) => state.permissions)
  return (
    <div
      className={cn(
        'min-h-dvh',
        dark ? 'bg-foreground text-primary-foreground scheme-dark' : 'bg-muted text-foreground',
      )}
    >
      <header className="flex items-center justify-between border-b border-current/10 px-4 py-3 sm:px-8">
        <div className="flex items-center gap-2 font-semibold">
          <Sprout aria-hidden="true" />
          {english ? 'Soybean Admin' : 'Soybean 管理系统'}
        </div>
        {children}
      </header>
      <main data-testid="template-home" className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-semibold">{english ? 'Home' : '首页'}</h1>
        <Card
          className={cn(
            'border-border',
            dark && 'border-primary-foreground/15 bg-primary text-primary-foreground',
          )}
        >
          <CardHeader className="flex items-center gap-3">
            <ShieldCheck className="size-6" aria-hidden="true" />
            <h2 className="text-lg font-semibold">{username}</h2>
            <span className="text-sm opacity-75">{role}</span>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-2">{english ? 'Permissions' : '当前权限'}</span>
            {permissions.map((code) => (
              <span key={code} className="rounded-md bg-current/5 px-3 py-1">
                {permissionLabels[code][english ? 1 : 0]}
              </span>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
