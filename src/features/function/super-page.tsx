import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function SuperPage({ english }: { english: boolean }) {
  const title = english ? 'Super admin visible' : '超级管理员可见'
  return (
    <Card data-testid="function-super-page" className="gap-0 border-0 py-0">
      <CardHeader className="block border-b border-border px-4 py-3 [.border-b]:pb-3">
        <CardTitle className="text-base leading-6 font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-4 py-3 text-sm">
        {english
          ? 'This page is accessible to super admins (R_SUPER).'
          : '此页面仅超级管理员（R_SUPER）可见。'}
      </CardContent>
    </Card>
  )
}
