import { useMutation, useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import {
  Barcode,
  Bell,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Copy,
  FileText,
  Folder,
  FolderPlus,
  House,
  Inbox,
  Info,
  LayoutDashboard,
  List,
  Menu,
  Monitor,
  Pencil,
  Plus,
  Puzzle,
  RefreshCw,
  Settings,
  Settings2,
  ShieldCheck,
  Star,
  Trash2,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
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
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { cn, fetchClient } from '@/sdk'
import {
  buildMenuPayload,
  buildMenuTree,
  createMenuForm,
  deriveMenuRoute,
  resolveMenuFields,
  resolvePageOptions,
  restoreMenuForm,
  validateMenuForm,
  toggleMenuBranch,
  visibleMenuRows,
  type MenuForm,
  type MenuPayload,
  type MenuRecord,
  type MenuTreeNode,
} from './logic'

type Translate = (zh: string, en: string) => string
type Editor = { parentId: number; original?: MenuRecord }
type Overlay = Editor | { ids: number[]; name?: string }
const endpoint = '/api/v1/menus'
const outline = 'h-7 border-primary px-2 text-primary hover:text-primary dark:border-primary'
const danger =
  'h-7 border-destructive px-2 text-destructive hover:text-destructive dark:border-destructive'
const localIcons = new Map<string, LucideIcon>([
  ['home', House],
  ['dashboard', LayoutDashboard],
  ['menu', Menu],
  ['folder', Folder],
  ['user', User],
  ['settings', Settings],
  ['star', Star],
])
const iconNames = new Map<string, LucideIcon>([
  ...localIcons,
  ['account', User],
  ['account-group', Users],
  ['shield-account', ShieldCheck],
  ['cog', Settings],
  ['chart-bar', ChartColumn],
  ['file', FileText],
  ['format-list-bulleted', List],
  ['monitor', Monitor],
  ['bell', Bell],
  ['puzzle', Puzzle],
  ['barcode', Barcode],
  ['content-copy', Copy],
  ['information', Info],
  ['alert-circle', CircleAlert],
])

function MenuIcon({ icon, iconType }: Pick<MenuForm, 'icon' | 'iconType'>) {
  if (!icon) return <span className="text-muted-foreground">—</span>
  const name = icon.replace(/^.*:/, '').replace(/-outline$/, '')
  const Icon = (iconType === '2' ? localIcons.get(icon) : iconNames.get(name)) ?? CircleHelp
  return (
    <span className="inline-flex align-middle" title={icon} role="img" aria-label={icon}>
      <Icon className="size-[18px]" />
    </span>
  )
}

type FieldProps = {
  id: string
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}
function Field({ id, label, required, error, children }: FieldProps) {
  return (
    <div className="grid min-w-0 grid-cols-[100px_minmax(0,1fr)] items-start gap-2">
      <Label
        id={id + '-label'}
        htmlFor={id}
        className="min-h-9 justify-end gap-1 text-right text-sm font-normal leading-5"
      >
        {required && (
          <span aria-hidden className="text-destructive">
            *
          </span>
        )}
        {label}
      </Label>
      <div className="min-w-0">
        {children}
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
    </div>
  )
}

function Choice({
  id,
  value,
  labels,
  disabled,
  change,
}: {
  id: string
  value: '1' | '2'
  labels: [string, string]
  disabled?: boolean
  change: (value: '1' | '2') => void
}) {
  return (
    <RadioGroup
      id={id}
      data-testid={id}
      aria-labelledby={id + '-label'}
      aria-disabled={disabled}
      disabled={disabled}
      className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1"
      value={value}
      onValueChange={(next) => {
        if (next === '1' || next === '2') change(next)
      }}
    >
      {(['1', '2'] as const).map((key, i) => (
        <Label key={key} htmlFor={id + key} className="cursor-pointer gap-1.5 font-normal">
          <RadioGroupItem id={id + key} value={key} disabled={disabled} />
          {labels[i]}
        </Label>
      ))}
    </RadioGroup>
  )
}

function Picker({
  id,
  value,
  options,
  change,
  placeholder,
  clearable = false,
}: {
  id: string
  value: string | null
  options: string[]
  change: (value: string) => void
  placeholder: string
  clearable?: boolean
}) {
  return (
    <Select value={value ?? ''} onValueChange={(next) => change(next === '__clear__' ? '' : next)}>
      <SelectTrigger id={id} data-testid={id} className="w-full min-w-0">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="soybean-ui max-h-64 border-border">
        {clearable && <SelectItem value="__clear__">—</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {id === 'menu-icon' && <MenuIcon icon={option} iconType="2" />}
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function Pairs({
  buttons = false,
  items,
  change,
  t,
}: {
  buttons?: boolean
  items: [string, string][]
  change: (items: [string, string][]) => void
  t: Translate
}) {
  const label = buttons ? t('按钮', 'Buttons') : t('路由参数', 'Route query')
  const fields = buttons
    ? [t('按钮编码', 'Code'), t('按钮描述', 'Description')]
    : [t('参数名', 'Key'), t('参数值', 'Value')]
  const ids = buttons
    ? ['menu-button-code', 'menu-button-desc']
    : ['menu-route-param-key', 'menu-route-param-value']
  return (
    <div
      data-testid={buttons ? 'menu-buttons' : 'menu-route-params'}
      className="grid min-w-0 gap-2 md:col-span-2 md:grid-cols-[100px_minmax(0,1fr)]"
    >
      <span className="text-sm md:pt-2 md:text-right">{label}</span>
      <div className="min-w-0 space-y-2">
        {items.map((row, index) => (
          <div
            key={index}
            data-testid={buttons ? 'menu-button-row' : 'menu-route-param-row'}
            className="flex items-center gap-2"
          >
            {row.map((value, column) => (
              <Input
                key={column}
                data-testid={ids[column]}
                aria-label={fields[column]}
                value={value}
                placeholder={fields[column]}
                onChange={(event) => {
                  const next = [...items]
                  const updated: [string, string] = [...row]
                  updated[column] = event.target.value
                  next[index] = updated
                  change(next)
                }}
              />
            ))}
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="border-input text-destructive"
              data-testid={buttons ? 'menu-button-remove' : 'menu-route-param-remove'}
              aria-label={t('移除', 'Remove ') + label + (index + 1)}
              onClick={() => change(items.filter((_, i) => i !== index))}
            >
              <X />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          data-testid={buttons ? 'menu-button-add' : 'menu-route-param-add'}
          className="w-full border-dashed border-input"
          onClick={(event) => {
            const add = event.currentTarget
            change([...items, ['', '']])
            requestAnimationFrame(() => {
              add.previousElementSibling?.querySelector('input')?.focus({ preventScroll: true })
              add.scrollIntoView({ block: 'nearest' })
            })
          }}
        >
          <Plus />
          {t('添加', 'Add')}
        </Button>
      </div>
    </div>
  )
}

function MenuEditor({
  editor,
  pages,
  pending,
  close,
  submit,
  t,
}: {
  editor: Editor
  pages: string[]
  pending: boolean
  close: () => void
  submit: (payload: MenuPayload) => void
  t: Translate
}) {
  const { original, parentId } = editor
  const [form, setForm] = useState(() =>
    original ? restoreMenuForm(original) : createMenuForm(parentId),
  )
  const [attempted, setAttempted] = useState(false)
  const fields = resolveMenuFields({ ...form, isEdit: Boolean(original) })
  const options = resolvePageOptions(pages, form.routeName)
  const errors = validateMenuForm(form, original)
  const firstError = Object.values(errors)[0]
  const title = original
    ? t('编辑菜单', 'Edit menu')
    : parentId
      ? t('新增子菜单', 'Add submenu')
      : t('新增菜单', 'Add menu')
  function update(values: Partial<MenuForm>) {
    setForm((current) => ({ ...current, ...values }))
  }
  function toggle(
    key: 'keepAlive' | 'constant' | 'hideInMenu' | 'multiTab',
    id: string,
    label: string,
  ) {
    return (
      <Field id={id} label={label}>
        <div className="flex h-9 items-center gap-2">
          <Switch
            id={id}
            data-testid={id}
            checked={form[key]}
            onCheckedChange={(checked) => update({ [key]: checked })}
          />
          <Label htmlFor={id} className="font-normal">
            {form[key] ? t('是', 'Yes') : t('否', 'No')}
          </Label>
        </div>
      </Field>
    )
  }
  const error = (key: keyof MenuForm) => (attempted ? errors[key] : undefined)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent
        data-testid="menu-operate-dialog"
        data-parent-id={parentId}
        data-menu-id={original?.id}
        aria-describedby={undefined}
        className="soybean-ui grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden border-border bg-card p-0 text-card-foreground sm:max-w-[800px]"
      >
        <DialogHeader className="px-6 py-5 text-left">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div
          data-testid="menu-dialog-scroll"
          className="h-[480px] min-h-0 max-h-full overflow-y-auto overscroll-contain px-4 sm:px-6"
        >
          <form
            id="menu-form"
            data-testid="menu-form"
            noValidate
            className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-5 py-1 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (pending) return
              setAttempted(true)
              if (firstError) {
                event.currentTarget.querySelector<HTMLElement>('[data-invalid="true"]')?.focus()
                return
              }
              submit(buildMenuPayload(form, original))
            }}
          >
            <Field id="menu-type" label={t('菜单类型', 'Type')}>
              <Choice
                id="menu-type"
                labels={[t('目录', 'Directory'), t('菜单', 'Menu')]}
                value={form.menuType}
                disabled={fields.disableMenuType}
                change={(menuType) => update({ menuType })}
              />
            </Field>
            <Field
              id="menu-name"
              label={t('菜单名称', 'Menu name')}
              required
              error={error('menuName')}
            >
              <Input
                id="menu-name"
                data-testid="menu-name"
                required
                placeholder={t('请输入菜单名称', 'Menu name')}
                value={form.menuName}
                data-invalid={!!errors.menuName}
                aria-invalid={!!error('menuName')}
                onChange={(event) => update({ menuName: event.target.value })}
              />
            </Field>
            <Field
              id="menu-route-name"
              label={t('路由名称', 'Route name')}
              required
              error={error('routeName')}
            >
              <Input
                id="menu-route-name"
                data-testid="menu-route-name"
                required
                placeholder={t('请输入路由名称', 'Route name')}
                data-invalid={!!errors.routeName}
                aria-invalid={!!error('routeName')}
                value={form.routeName}
                onChange={(event) => {
                  const routeName = event.target.value
                  update({ routeName, ...deriveMenuRoute(routeName, form.pathParam) })
                }}
              />
            </Field>
            <Field
              id="menu-route-path"
              label={t('路由路径', 'Route path')}
              required
              error={error('routePath')}
            >
              <Input
                id="menu-route-path"
                data-testid="menu-route-path"
                required
                disabled
                readOnly
                className="bg-muted disabled:opacity-100"
                placeholder={t('根据路由名称自动生成', 'Generated from route name')}
                value={form.routePath}
              />
            </Field>
            <Field
              id="menu-path-param"
              label={t('路径参数', 'Path param')}
              error={error('pathParam')}
            >
              <Input
                id="menu-path-param"
                data-testid="menu-path-param"
                value={form.pathParam}
                placeholder={t('请输入路径参数，如 id', 'e.g. id')}
                data-invalid={!!errors.pathParam}
                aria-invalid={!!error('pathParam')}
                onChange={(event) => {
                  const pathParam = event.target.value
                  const { routePath } = deriveMenuRoute(form.routeName, pathParam)
                  update({ pathParam, routePath })
                }}
              />
            </Field>
            {fields.showLayout && (
              <Field id="menu-layout" label={t('布局', 'Layout')}>
                <Picker
                  id="menu-layout"
                  options={['base', 'blank']}
                  value={form.layout}
                  placeholder={t('请选择布局', 'Select layout')}
                  change={(layout) => update({ layout: layout === 'blank' ? 'blank' : 'base' })}
                />
              </Field>
            )}
            {fields.showPage && (
              <Field id="menu-page-component" label={t('页面组件', 'Page')}>
                <Picker
                  id="menu-page-component"
                  options={resolvePageOptions(options, form.page ?? '')}
                  value={form.page}
                  placeholder={t('请选择页面组件', 'Select page')}
                  change={(page) => update({ page })}
                />
              </Field>
            )}
            <Field id="menu-i18n-key" label={t('国际化key', 'i18n key')}>
              <Input
                id="menu-i18n-key"
                data-testid="menu-i18n-key"
                placeholder={t('请输入国际化key', 'Translation key')}
                value={form.i18nKey ?? ''}
                onChange={(event) => update({ i18nKey: event.target.value })}
              />
            </Field>
            <Field id="menu-order" label={t('排序', 'Order')} error={error('order')}>
              <Input
                id="menu-order"
                data-testid="menu-order"
                type="number"
                value={form.order}
                data-invalid={!!errors.order}
                onChange={(event) => update({ order: Number(event.target.value) })}
              />
            </Field>
            <Field id="menu-icon-type" label={t('图标类型', 'Icon type')}>
              <Choice
                id="menu-icon-type"
                value={form.iconType}
                labels={['Iconify', t('本地图标', 'Local')]}
                change={(iconType) => update({ iconType, icon: '' })}
              />
            </Field>
            <Field id="menu-icon" label={t('图标', 'Icon')}>
              <div className="flex min-w-0 items-center gap-2">
                {form.iconType === '1' ? (
                  <Input
                    id="menu-icon"
                    data-testid="menu-icon"
                    value={form.icon}
                    list="menu-icons"
                    placeholder="mdi:home"
                    onChange={(event) => update({ icon: event.target.value })}
                  />
                ) : (
                  <Picker
                    id="menu-icon"
                    options={[...localIcons.keys()]}
                    value={form.icon}
                    change={(icon) => update({ icon })}
                    placeholder={t('请选择本地图标', 'Select icon')}
                  />
                )}
                <datalist id="menu-icons">
                  {[...iconNames.keys()].map((key) => (
                    <option key={key} value={'mdi:' + key} />
                  ))}
                </datalist>
                <span data-testid="menu-icon-preview" className="shrink-0 text-primary">
                  <MenuIcon {...form} />
                </span>
              </div>
            </Field>
            <Field
              id="menu-status"
              label={t('菜单状态', 'Status')}
              required
              error={error('status')}
            >
              <Choice
                id="menu-status"
                value={form.status}
                labels={[t('启用', 'Enabled'), t('禁用', 'Disabled')]}
                change={(status) => update({ status })}
              />
            </Field>
            {toggle('keepAlive', 'menu-keep-alive', t('缓存路由', 'Keep alive'))}
            {toggle('constant', 'menu-constant', t('常量路由', 'Constant'))}
            <Field id="menu-href" label={t('外链', 'External URL')}>
              <Input
                id="menu-href"
                data-testid="menu-href"
                value={form.href ?? ''}
                placeholder={t('请输入外链地址', 'Enter URL')}
                onChange={(event) => update({ href: event.target.value || null })}
              />
            </Field>
            {toggle('hideInMenu', 'menu-hide-in-menu', t('隐藏菜单', 'Hidden'))}
            {fields.showActiveMenu && (
              <Field id="menu-active-menu" label={t('活动菜单', 'Active menu')}>
                <Picker
                  id="menu-active-menu"
                  value={form.activeMenu}
                  options={resolvePageOptions(options, form.activeMenu ?? '')}
                  clearable
                  placeholder={t('请选择活动菜单', 'Select menu')}
                  change={(activeMenu) => update({ activeMenu: activeMenu || null })}
                />
              </Field>
            )}
            {toggle('multiTab', 'menu-multi-tab', t('支持多页签', 'Multiple tabs'))}
            <Field
              id="menu-fixed-index-in-tab"
              label={t('固定在页签中的序号', 'Fixed tab index')}
              error={error('fixedIndexInTab')}
            >
              <Input
                id="menu-fixed-index-in-tab"
                data-testid="menu-fixed-index-in-tab"
                type="number"
                placeholder={t('请输入序号', 'Index')}
                value={form.fixedIndexInTab ?? ''}
                data-invalid={!!errors.fixedIndexInTab}
                onChange={(event) =>
                  update({
                    fixedIndexInTab: event.target.value === '' ? null : Number(event.target.value),
                  })
                }
              />
            </Field>
            <Pairs
              t={t}
              items={form.routeParams.map(({ key, value }) => [key, value])}
              change={(rows) =>
                update({ routeParams: rows.map(([key, value]) => ({ key, value })) })
              }
            />
            <Pairs
              t={t}
              buttons
              items={form.buttons.map(({ code, desc }) => [code, desc])}
              change={(rows) => update({ buttons: rows.map(([code, desc]) => ({ code, desc })) })}
            />
          </form>
        </div>
        <DialogFooter
          data-testid="menu-dialog-footer"
          className="flex-row items-center justify-end gap-3 border-t border-border bg-card px-5 py-4"
        >
          {attempted && firstError && (
            <span
              data-testid="menu-form-error"
              role="alert"
              className="mr-auto text-xs text-destructive"
            >
              {firstError}
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            className="border-input"
            data-testid="menu-cancel"
            disabled={pending}
            onClick={close}
          >
            {t('取消', 'Cancel')}
          </Button>
          <Button type="submit" form="menu-form" data-testid="menu-confirm" disabled={pending}>
            {t('确认', 'Confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const columns = [
  ['id', 'ID', 'ID', 'w-10'],
  ['menuType', '菜单类型', 'Type', 'w-[72px]'],
  ['menuName', '菜单名称', 'Name', 'w-[140px]'],
  ['icon', '图标', 'Icon', 'w-12'],
  ['routeName', '路由名称', 'Route name', 'w-28'],
  ['routePath', '路由路径', 'Route path', 'w-auto'],
  ['status', '菜单状态', 'Status', 'w-[72px]'],
  ['hideInMenu', '隐藏菜单', 'Hidden', 'w-[72px]'],
  ['parentId', '父级菜单ID', 'Parent ID', 'w-[90px]'],
  ['order', '排序', 'Order', 'w-12'],
] as const
type Column = (typeof columns)[number][0]
const sticky = 'sticky right-0 border-l border-border'
const cell = 'border-b border-border px-1 py-2'
const tag = 'rounded-sm border-border bg-muted py-1 text-foreground'
const accentTag = 'rounded-sm border-primary/30 bg-secondary py-1 text-secondary-foreground'
const alertTag = 'rounded-sm border-destructive/30 bg-destructive/10 py-1 text-destructive'

function MenuCell({
  node,
  depth,
  column,
  expanded,
  toggle,
  t,
}: {
  node: MenuTreeNode
  depth: number
  column: Column
  expanded: boolean
  toggle: () => void
  t: Translate
}) {
  switch (column) {
    case 'menuName':
      return (
        <div
          className="flex items-center text-left"
          style={{ paddingInlineStart: Math.min(4, depth) * 16 }}
        >
          {node.children.length > 0 ? (
            <Button
              variant="ghost"
              size="icon-xs"
              data-testid="menu-row-expand"
              aria-label={
                (expanded ? t('折叠', 'Collapse ') : t('展开', 'Expand ')) + node.menuName
              }
              aria-expanded={expanded}
              onClick={toggle}
            >
              <ChevronRight className={cn('transition-transform', expanded && 'rotate-90')} />
            </Button>
          ) : (
            <span className="w-6 shrink-0" />
          )}
          <span className="truncate" title={node.menuName}>
            {node.menuName}
          </span>
        </div>
      )
    case 'menuType':
      return (
        <Badge className={node.menuType === '1' ? tag : accentTag}>
          {node.menuType === '1' ? t('目录', 'Directory') : t('菜单', 'Menu')}
        </Badge>
      )
    case 'icon':
      return <MenuIcon {...node} />
    case 'status':
      return (
        <Badge className={node.status === '1' ? accentTag : alertTag}>
          {node.status === '1' ? t('启用', 'Enabled') : t('禁用', 'Disabled')}
        </Badge>
      )
    case 'hideInMenu':
      return (
        <Badge className={node.hideInMenu ? alertTag : tag}>
          {node.hideInMenu ? t('是', 'Yes') : t('否', 'No')}
        </Badge>
      )
    default:
      return (
        <span className="block truncate" title={String(node[column])}>
          {node[column]}
        </span>
      )
  }
}

function RowActions({
  node,
  open,
  t,
}: {
  node: MenuTreeNode
  open: (overlay: Overlay) => void
  t: Translate
}) {
  const add = t('新增子菜单', 'Add child')
  const edit = t('编辑', 'Edit')
  const remove = t('删除', 'Delete')
  return (
    <div className="flex items-center justify-end gap-1.5 sm:pr-1">
      {node.menuType === '1' && (
        <Button
          data-testid="menu-add-child"
          variant="outline"
          size="sm"
          className={outline}
          aria-label={add}
          onClick={() => open({ parentId: node.id })}
        >
          <FolderPlus className="sm:hidden" />
          <span className="hidden sm:inline">{add}</span>
        </Button>
      )}
      <Button
        data-testid="menu-edit"
        variant="outline"
        size="sm"
        className={outline}
        aria-label={edit}
        onClick={() => open({ parentId: node.parentId, original: node })}
      >
        <Pencil className="sm:hidden" />
        <span className="hidden sm:inline">{edit}</span>
      </Button>
      <Button
        data-testid="menu-delete"
        variant="outline"
        size="sm"
        className={danger}
        aria-label={remove}
        onClick={() => open({ ids: [node.id], name: node.menuName })}
      >
        <Trash2 className="sm:hidden" />
        <span className="hidden sm:inline">{remove}</span>
      </Button>
    </div>
  )
}

function MenuPagination({
  total,
  page,
  size,
  change,
  t,
}: {
  total: number
  page: number
  size: number
  change: (page: number, size: number) => void
  t: Translate
}) {
  const count = Math.max(1, Math.ceil(total / size))
  return (
    <Pagination
      data-testid="menu-pagination"
      aria-label={t('菜单分页', 'Menu pages')}
      className="mt-auto flex-wrap items-center justify-end gap-3 text-sm"
    >
      <span className="text-muted-foreground">{t('共 ' + total + ' 条', total + ' items')}</span>
      <PaginationContent>
        <PaginationItem>
          <Button
            variant="outline"
            className="border-input"
            size="icon-sm"
            aria-label={t('上一页', 'Previous')}
            disabled={page === 1}
            onClick={() => change(page - 1, size)}
          >
            <ChevronLeft />
          </Button>
        </PaginationItem>
        {Array.from({ length: count }, (_, index) => index + 1)
          .filter((value) => Math.abs(value - page) <= 2)
          .map((value) => (
            <PaginationItem key={value}>
              <Button
                variant="outline"
                size="icon-sm"
                aria-current={value === page ? 'page' : undefined}
                className={
                  value === page
                    ? 'border-primary text-primary dark:border-primary'
                    : 'border-input'
                }
                onClick={() => change(value, size)}
              >
                {value}
              </Button>
            </PaginationItem>
          ))}
        <PaginationItem>
          <Button
            variant="outline"
            className="border-input"
            size="icon-sm"
            aria-label={t('下一页', 'Next')}
            disabled={page >= count}
            onClick={() => change(page + 1, size)}
          >
            <ChevronRight />
          </Button>
        </PaginationItem>
      </PaginationContent>
      <Select value={String(size)} onValueChange={(value) => change(1, Number(value))}>
        <SelectTrigger size="sm" aria-label={t('每页条数', 'Page size')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="soybean-ui border-border">
          {[10, 15, 20, 25, 30].map((value) => (
            <SelectItem key={value} value={String(value)}>
              {value}
              {t(' 条/页', ' / page')}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Pagination>
  )
}

async function writeMenu(command: MenuPayload | { ids: number[] }) {
  if ('ids' in command) {
    const { data, response } = await fetchClient.DELETE(endpoint, { body: command })
    if (!data || !data.deletedCount) throw new Error(String(response.status))
    return null
  }
  const { data, response } =
    command.id === undefined
      ? await fetchClient.POST(endpoint, { body: command })
      : await fetchClient.PUT(endpoint, { body: { ...command, id: command.id } })
  if (!data) throw new Error(String(response.status))
  return data
}

function useMenuList(identityKey: string) {
  const search = useLocation({ select: (location) => location.searchStr })
  const [recovered, setRecovered] = useState(false)
  const params = new URLSearchParams(search)
  const mock = !import.meta.env.VITE_API_BASE && !recovered
  const query = {
    mock500: mock && params.get('mock500') === '1' ? 1 : undefined,
    empty: mock && params.get('empty') === '1' ? 1 : undefined,
  }
  const list = useQuery({
    queryKey: ['manage-menus', identityKey, query],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const { data, response } = await fetchClient.GET(endpoint, { params: { query }, signal })
      if (!data) throw new Error(String(response.status))
      return data
    },
  })
  async function refresh() {
    if (query.mock500 || query.empty) setRecovered(true)
    else await list.refetch()
  }
  return { list, refresh }
}

export function MenuPage({ identityKey, english }: { identityKey: string; english: boolean }) {
  const t: Translate = (zh, en) => (english ? en : zh)
  const { list, refresh } = useMenuList(identityKey)
  const roots = useMemo(() => buildMenuTree(list.data?.records ?? []), [list.data])
  const [expanded, setExpanded] = useState(new Set<number>())
  const [selected, setSelected] = useState(new Set<number>())
  const [hidden, setHidden] = useState<Column[]>([])
  const [size, setSize] = useState(10)
  const [current, setCurrent] = useState(1)
  const [overlay, setOverlay] = useState<Overlay>()
  const scroll = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const page = Math.min(current, Math.max(1, Math.ceil(roots.length / size)))
  const rows = visibleMenuRows(roots.slice((page - 1) * size, page * size), expanded)
  const shown = columns.filter(([key]) => !hidden.includes(key))
  const checked = rows.filter(({ node }) => selected.has(node.id)).length
  const selectedIds =
    list.data?.records.filter((row) => selected.has(row.id)).map((row) => row.id) ?? []
  function select(ids: number[], on: boolean) {
    const next = new Set(selected)
    for (const id of ids) {
      if (on) next.add(id)
      else next.delete(id)
    }
    setSelected(next)
  }
  function open(value: Overlay) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOverlay(value)
  }
  function dismiss() {
    setOverlay(undefined)
    opener.current?.focus({ preventScroll: true })
  }
  const mutation = useMutation({
    mutationFn: writeMenu,
    onError: () => toast.error(t('操作失败，请重试', 'Unable to save changes. Try again.')),
    onSuccess: async (row, command) => {
      await refresh()
      if (row && !('ids' in command)) {
        if (row.parentId) setExpanded((previous) => new Set(previous).add(row.parentId))
        else {
          const updated = buildMenuTree([
            ...(list.data?.records ?? []).filter((item) => item.id !== row.id),
            row,
          ])
          setCurrent(1 + Math.floor(updated.findIndex((item) => item.id === row.id) / size))
        }
        toast.success(command.id ? t('修改成功', 'Menu updated') : t('新增成功', 'Menu created'))
      } else toast.success(t('删除成功', 'Deleted'))
      setSelected(new Set())
      dismiss()
    },
  })
  const pending = mutation.isPending
  function close() {
    if (!pending) dismiss()
  }
  const settings = t('列设置', 'Columns')
  return (
    <section data-testid="menu-management-page" className="min-w-0">
      <Card className="min-w-0 gap-3 border-0 px-3 py-3 sm:h-[calc(100dvh-180px)] sm:min-h-[420px] sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-base font-medium">{t('菜单列表', 'Menu list')}</h1>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Button
              data-testid="menu-add"
              size="sm"
              variant="outline"
              className={outline}
              disabled={!list.data || list.isError}
              onClick={() => open({ parentId: 0 })}
            >
              <Plus />
              {t('新增', 'Add')}
            </Button>
            <Button
              data-testid="menu-batch-delete"
              size="sm"
              variant="outline"
              className={cn(
                danger,
                'disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100',
              )}
              disabled={!selectedIds.length || list.isError}
              onClick={() => open({ ids: selectedIds })}
            >
              <Trash2 />
              {t('批量删除', 'Delete selected')}
              {selectedIds.length > 0 && ' (' + selectedIds.length + ')'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 border-input"
              aria-label={t('刷新', 'Refresh')}
              disabled={list.isFetching}
              onClick={() => {
                setSelected(new Set())
                void refresh()
              }}
            >
              <RefreshCw className={cn(list.isFetching && 'animate-spin')} />
              <span className="hidden sm:inline">{t('刷新', 'Refresh')}</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  data-testid="menu-column-settings"
                  size="sm"
                  variant="outline"
                  className="h-7 border-input"
                  aria-label={settings}
                >
                  <Settings2 />
                  <span className="hidden sm:inline">{settings}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="soybean-ui w-44 border-border">
                {columns.map(([key, zh, en]) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={!hidden.includes(key)}
                    disabled={key === 'menuName'}
                    onSelect={(event) => event.preventDefault()}
                    onCheckedChange={(on) =>
                      setHidden(on ? hidden.filter((id) => id !== key) : [...hidden, key])
                    }
                  >
                    {t(zh, en)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {list.isError ? (
          <div
            data-testid="menu-error"
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-4 py-14"
          >
            <CircleAlert className="size-10 text-destructive" />
            {t('加载菜单列表失败', 'Could not load menus')} ({list.error.message})
            <Button data-testid="menu-retry" onClick={refresh}>
              {t('重试', 'Retry')}
            </Button>
          </div>
        ) : !list.data ? (
          <div
            role="status"
            aria-label={t('正在加载菜单', 'Loading menus')}
            className="space-y-2 overflow-hidden"
          >
            {Array.from({ length: 10 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (
          <>
            <div
              ref={scroll}
              data-testid="menu-table-scroll"
              className="isolate min-h-0 w-full overflow-auto rounded-md border border-border"
            >
              <table
                data-testid="menu-tree-table"
                aria-label={t('菜单列表', 'Menu list')}
                className="w-full min-w-[1088px] table-fixed border-separate border-spacing-0 text-center text-sm"
              >
                <thead>
                  <tr className="whitespace-nowrap [&>th]:sticky [&>th]:top-0 [&>th]:bg-muted [&>th]:font-medium">
                    <th scope="col" className={cn(cell, 'z-20 w-11')}>
                      <Checkbox
                        data-testid="menu-select-all"
                        disabled={!rows.length}
                        aria-label={t('全选当前可见菜单', 'Select visible menus')}
                        checked={
                          checked === 0 ? false : checked === rows.length ? true : 'indeterminate'
                        }
                        className="data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground"
                        onCheckedChange={(value) =>
                          select(
                            rows.map(({ node }) => node.id),
                            value === true,
                          )
                        }
                      />
                    </th>
                    {shown.map(([key, zh, en, width]) => (
                      <th key={key} scope="col" className={cn(cell, 'z-20', width)}>
                        {t(zh, en)}
                      </th>
                    ))}
                    <th
                      scope="col"
                      data-testid="menu-actions-column"
                      className={cn(cell, sticky, 'z-30 w-36 sm:w-[230px]')}
                    >
                      {t('操作', 'Actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ node, depth }) => (
                    <tr
                      key={node.id}
                      data-testid="menu-table-row"
                      data-id={node.id}
                      data-parent-id={node.parentId}
                      data-depth={depth}
                      className={cn(
                        'group last:[&>td]:border-b-0 hover:bg-muted',
                        selected.has(node.id) && 'bg-secondary',
                      )}
                    >
                      <td className={cell}>
                        <Checkbox
                          data-testid="menu-row-checkbox"
                          aria-label={t('选择', 'Select ') + node.menuName}
                          checked={selected.has(node.id)}
                          onCheckedChange={(value) => select([node.id], value === true)}
                        />
                      </td>
                      {shown.map(([key]) => (
                        <td key={key} className={cell}>
                          <MenuCell
                            node={node}
                            depth={depth}
                            column={key}
                            t={t}
                            expanded={expanded.has(node.id)}
                            toggle={() => setExpanded(toggleMenuBranch(expanded, node))}
                          />
                        </td>
                      ))}
                      <td
                        className={cn(
                          cell,
                          sticky,
                          'z-10 group-hover:bg-muted',
                          selected.has(node.id) ? 'bg-secondary' : 'bg-card',
                        )}
                      >
                        <RowActions node={node} open={open} t={t} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && (
                <div
                  data-testid="menu-empty"
                  className="sticky left-0 flex flex-col items-center gap-3 py-16 text-muted-foreground"
                >
                  <Inbox className="size-10" />
                  {t('暂无菜单数据', 'No menus yet')}
                </div>
              )}
            </div>
            <MenuPagination
              total={roots.length}
              page={page}
              size={size}
              t={t}
              change={(next, limit) => {
                setCurrent(next)
                setSize(limit)
                setSelected(new Set())
                scroll.current?.scrollTo(0, 0)
              }}
            />
          </>
        )}
      </Card>
      {overlay &&
        ('ids' in overlay ? (
          <AlertDialog
            open
            onOpenChange={(value) => {
              if (!value) close()
            }}
          >
            <AlertDialogContent
              data-testid="menu-delete-dialog"
              className="soybean-ui border-border bg-card text-card-foreground"
            >
              <AlertDialogHeader>
                <AlertDialogTitle>{t('确认删除', 'Confirm deletion')}</AlertDialogTitle>
                <AlertDialogDescription className="wrap-anywhere">
                  {overlay.name
                    ? t('确定删除「' + overlay.name + '」吗？', 'Delete “' + overlay.name + '”? ')
                    : t(
                        '确定删除选中的 ' + overlay.ids.length + ' 项菜单吗？',
                        'Delete ' + overlay.ids.length + ' selected menus? ',
                      )}
                  {t('目录下的所有子菜单也会被删除。', 'All submenus will also be deleted.')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  data-testid="menu-delete-cancel"
                  className="border-input"
                  disabled={pending}
                >
                  {t('取消', 'Cancel')}
                </AlertDialogCancel>
                <AlertDialogAction
                  data-testid="menu-delete-confirm"
                  disabled={pending}
                  className="bg-destructive text-background hover:bg-destructive/90"
                  onClick={(event) => {
                    event.preventDefault()
                    mutation.mutate({ ids: overlay.ids })
                  }}
                >
                  {t('确认', 'Confirm')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <MenuEditor
            editor={overlay}
            pages={list.data?.pages ?? []}
            pending={pending}
            close={close}
            submit={(payload) => mutation.mutate(payload)}
            t={t}
          />
        ))}
    </section>
  )
}
