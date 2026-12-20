import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ProfileProps {
  userId: string
  userName: string
  roles: string[]
  english: boolean
}

export function ProfilePage({ userId, userName, roles, english }: ProfileProps) {
  return (
    <section data-testid="profile-page">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{english ? 'Profile' : '个人资料'}</h1>
        <Button asChild variant="link">
          <Link to="/home">
            <ArrowLeft />
            {english ? 'Home' : '返回首页'}
          </Link>
        </Button>
      </div>
      <Card className="border-border">
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-8 gap-y-5 text-sm">
            <dt className="text-muted-foreground">{english ? 'Username' : '用户名'}</dt>
            <dd className="font-semibold">{userName}</dd>
            <dt className="text-muted-foreground">{english ? 'User ID' : '用户 ID'}</dt>
            <dd>{userId}</dd>
            <dt className="text-muted-foreground">{english ? 'Roles' : '角色'}</dt>
            <dd className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <Badge key={role} variant="secondary">
                  {role}
                </Badge>
              ))}
            </dd>
          </dl>
        </CardContent>
      </Card>
    </section>
  )
}
