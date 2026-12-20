import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface ManageProps {
  section: 'user' | 'role' | 'menu'
  title: string
  english: boolean
  accounts: { username: string; code: string; name: string }[]
  links: { label: string; path: string }[]
}

export function ManagePage({ section, title, english, accounts, links }: ManageProps) {
  const role = english ? 'Role' : '角色名称'
  const views = {
    user: {
      id: 'manage-user-page',
      headings: [english ? 'Demo account' : '演示账号', role],
      rows: accounts.map((account) => [account.username, account.name]),
    },
    role: {
      id: 'manage-role-page',
      headings: [role, english ? 'Role code' : '角色编码'],
      rows: accounts.map((account) => [account.name, account.code]),
    },
    menu: {
      id: 'manage-menu-page',
      headings: [english ? 'Visible menu' : '可见菜单', english ? 'Destination' : '访问路径'],
      rows: links.map((link) => [link.label, link.path]),
    },
  }
  const { id, headings, rows } = views[section]
  return (
    <Card data-testid={id} className="border-border">
      <CardHeader>
        <h1 className="text-lg font-semibold">{title}</h1>
      </CardHeader>
      <CardContent>
        <table className="w-full table-fixed text-left text-sm">
          <thead className="bg-muted">
            <tr>
              {headings.map((heading) => (
                <th key={heading} scope="col" className="p-3 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, value]) => (
              <tr key={name} className="border-b border-border last:border-0">
                <th scope="row" className="p-3 font-normal">
                  {name}
                </th>
                <td className="p-3 wrap-anywhere text-muted-foreground">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
