import { ShieldCheck, Sprout } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { useAuthStore, type PermissionCode } from '@/sdk'

const permissionLabels: Record<PermissionCode, [string, string]> = {
  'admin:all': ['全部权限', 'Full access'],
  'order:read': ['查看订单', 'View orders'],
  'order:write': ['编辑订单', 'Edit orders'],
  'order:delete': ['删除订单', 'Delete orders'],
}

interface HomeProps {
  userName: string
  roles: string[]
  role: string
  english: boolean
  children: ReactNode
}

export function HomePage({ userName, roles, role, english, children }: HomeProps) {
  const permissions = useAuthStore((state) => state.permissions)
  return (
    <div data-testid="home-page" className="soybean-ui min-h-dvh bg-muted text-foreground">
      <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 sm:px-8">
        <div className="flex items-center gap-2 font-semibold text-primary">
          <Sprout aria-hidden="true" />
          {english ? 'Soybean Admin' : 'Soybean 管理系统'}
        </div>
        {children}
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-semibold">{english ? 'Home' : '首页'}</h1>
        <Card className="border-border">
          <CardHeader className="flex flex-wrap items-center gap-3">
            <ShieldCheck className="size-6 text-primary" aria-hidden="true" />
            <h2 data-testid="home-username" className="text-lg font-semibold">
              {userName}
            </h2>
            <div data-testid="home-roles" className="flex flex-wrap items-center gap-2 text-sm">
              {role}
              {roles.map((code) => (
                <Badge key={code} variant="secondary">
                  {code}
                </Badge>
              ))}
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-2 text-muted-foreground">
              {english ? 'Permissions' : '当前权限'}
            </span>
            {permissions.map((code) => (
              <Badge key={code} variant="outline">
                {permissionLabels[code][english ? 1 : 0]}
              </Badge>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
