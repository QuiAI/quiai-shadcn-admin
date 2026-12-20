import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function AdminPage({ english }: { english: boolean }) {
  const title = english ? 'Admin visible' : '管理员可见'
  return (
    <Card data-testid="function-admin-page" className="gap-0 border-0 py-0">
      <CardHeader className="block border-b border-border px-4 py-3 [.border-b]:pb-3">
        <CardTitle className="text-base leading-6 font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-4 py-3 text-sm">
        {english
          ? 'This page is accessible to super admins and admins.'
          : '此页面超级管理员（R_SUPER）和管理员（R_ADMIN）可见。'}
      </CardContent>
    </Card>
  )
}
