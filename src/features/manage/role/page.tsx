import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Inbox,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useCallback, useMemo, useRef, useState, type RefObject } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn, fetchClient } from '@/sdk'
import {
  buildRoleQuery,
  createRoleDraft,
  createRoleSearch,
  getScrollX,
  isCurrentRoleAuthResponse,
  matchesRole,
  menuState,
  toggleButtonPermission,
  toggleMenuPermission,
  validateRoleDraft,
  type AuthChange,
  type AuthData,
  type AuthRequest,
  type MenuNode,
  type RoleQuery,
  type RoleRow,
} from './logic'

type Locale = { english: boolean }
type Props = Locale & { identityKey: string }
type Draft = ReturnType<typeof createRoleDraft>
type Filters = ReturnType<typeof createRoleSearch>
const endpoint = '/api/v1/roles'
const permissions = '/api/v1/roles/permissions'
const primaryOutline = 'h-7 border-primary text-primary dark:border-primary'
const disabledStyle =
  'disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100'
const deleteOutline = cn(
  'h-7 border-destructive text-destructive dark:border-destructive hover:text-destructive',
  disabledStyle,
)
const mixedCheck =
  'relative inline-grid place-items-center data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground data-[state=indeterminate]:after:absolute data-[state=indeterminate]:after:h-0.5 data-[state=indeterminate]:after:w-2.5 data-[state=indeterminate]:after:bg-current data-[state=indeterminate]:[&_svg]:hidden'
const textFields = [
  { key: 'roleName', search: 'role-search-name', form: 'role-form-name' },
  { key: 'roleCode', search: 'role-search-code', form: 'role-form-code' },
] as const
const columnKeys = [
  'selection',
  'index',
  'roleName',
  'roleCode',
  'roleDesc',
  'status',
  'operate',
] as const
type ColumnKey = (typeof columnKeys)[number]

function labels(english: boolean) {
  return {
    selection: english ? 'Select' : '选择',
    index: english ? 'No.' : '序号',
    roleName: english ? 'Role name' : '角色名称',
    roleCode: english ? 'Role code' : '角色编码',
    roleDesc: english ? 'Description' : '角色描述',
    status: english ? 'Status' : '角色状态',
    operate: english ? 'Actions' : '操作',
  }
}
function statusLabel(status: '1' | '2', english: boolean) {
  if (status === '1') return english ? 'Enabled' : '启用'
  return english ? 'Disabled' : '禁用'
}

function RoleSearch({ english, submit }: Locale & { submit: (filters: Filters) => void }) {
  const [filters, setFilters] = useState(createRoleSearch)
  const names = labels(english)
  return (
    <Card data-testid="role-search-panel" className="shrink-0 gap-0 border-0 px-4 py-0">
      <Collapsible defaultOpen>
        <CollapsibleTrigger asChild>
          <Button
            data-testid="role-search-toggle"
            variant="ghost"
            className="group h-[46px] w-full justify-start rounded-none px-0! hover:bg-transparent"
          >
            <ChevronRight className="transition-transform group-data-[state=open]:rotate-90" />
            {english ? 'Search' : '搜索'}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <form
            className="grid gap-y-4 pt-3 pb-7 sm:grid-cols-2 xl:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault()
              submit(filters)
            }}
          >
            {textFields.map(({ key, search }) => (
              <div key={key} className="grid grid-cols-[80px_minmax(0,1fr)] sm:pr-6">
                <Label htmlFor={search} className="justify-end pr-3 font-normal">
                  {names[key]}
                </Label>
                <Input
                  id={search}
                  data-testid={search}
                  className="h-[34px] text-sm"
                  value={filters[key]}
                  placeholder={
                    english ? 'Enter ' + names[key].toLowerCase() : '请输入' + names[key]
                  }
                  onChange={(event) => setFilters({ ...filters, [key]: event.target.value })}
                />
              </div>
            ))}
            <div className="grid grid-cols-[80px_minmax(0,1fr)] sm:pr-6">
              <Label htmlFor="role-search-status" className="justify-end pr-3 font-normal">
                {names.status}
              </Label>
              <Select
                value={filters.status ?? ''}
                onValueChange={(value) =>
                  setFilters({ ...filters, status: value === '1' || value === '2' ? value : null })
                }
              >
                <SelectTrigger
                  id="role-search-status"
                  data-testid="role-search-status"
                  className="w-full data-[size=default]:h-[34px]"
                >
                  <SelectValue placeholder={english ? 'Select status' : '请选择角色状态'} />
                </SelectTrigger>
                <SelectContent className="soybean-ui border-border" position="popper">
                  <SelectItem value="1">{statusLabel('1', english)}</SelectItem>
                  <SelectItem value="2">{statusLabel('2', english)}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3 sm:pr-6">
              <Button
                type="button"
                data-testid="role-search-reset"
                variant="outline"
                className="h-[34px] border-input"
                onClick={() => {
                  const initial = createRoleSearch()
                  setFilters(initial)
                  submit(initial)
                }}
              >
                <RotateCw />
                {english ? 'Reset' : '重置'}
              </Button>
              <Button
                type="submit"
                data-testid="role-search-submit"
                variant="outline"
                className={cn(primaryOutline, 'h-[34px]')}
              >
                <Search />
                {english ? 'Search' : '搜索'}
              </Button>
            </div>
          </form>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

type MenuData = Extract<AuthData, { type: 'menu' }>
function MenuEditor({
  data,
  english,
  change,
  saving,
  onChange,
}: Locale & {
  data: MenuData
  change?: AuthChange
  saving: boolean
  onChange: (change: AuthChange) => void
}) {
  const { home, menuIds } = change?.type === 'menu' ? change : data
  const checks = menuState(data.nodes, menuIds)
  const [expanded, setExpanded] = useState<number[]>([])
  function branch(parentId: MenuNode['parentId']) {
    return data.nodes
      .filter((node) => node.parentId === parentId)
      .map((node) => {
        const { id } = node
        const label = english ? node.en : node.label
        const hasChildren = data.nodes.some((child) => child.parentId === id)
        const open = expanded.includes(id)
        return (
          <li key={id}>
            <div className="flex h-9 items-center gap-1 rounded-md hover:bg-muted">
              {hasChildren ? (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  data-testid="menu-auth-expand"
                  disabled={saving}
                  aria-expanded={open}
                  aria-label={label}
                  onClick={() =>
                    setExpanded(open ? expanded.filter((key) => key !== id) : [...expanded, id])
                  }
                >
                  <ChevronRight className={cn(open && 'rotate-90')} />
                </Button>
              ) : (
                <span className="w-6" />
              )}
              <Label className="h-full flex-1 cursor-pointer font-normal">
                <Checkbox
                  data-testid="menu-auth-checkbox"
                  data-menu-id={id}
                  disabled={saving}
                  className={mixedCheck}
                  checked={
                    checks.halfCheckedIds.includes(id)
                      ? 'indeterminate'
                      : checks.checkedIds.includes(id)
                  }
                  onCheckedChange={(value) => {
                    const next = toggleMenuPermission(
                      data.nodes,
                      checks.checkedIds,
                      id,
                      value === true,
                    )
                    onChange({ type: 'menu', home, menuIds: next.checkedIds })
                  }}
                />
                {label}
              </Label>
            </div>
            {hasChildren && open && <ul className="pl-6">{branch(id)}</ul>}
          </li>
        )
      })
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <Label htmlFor="menu-home">{english ? 'Home page' : '首页'}</Label>
        <Select
          value={data.pages.length ? home : ''}
          disabled={saving || !data.pages.length}
          onValueChange={(value) => {
            onChange({ type: 'menu', home: value, menuIds: checks.checkedIds })
          }}
        >
          <SelectTrigger
            id="menu-home"
            data-testid="menu-auth-home"
            className="w-40 disabled:opacity-100 data-[size=default]:h-[34px]"
          >
            <SelectValue placeholder={english ? 'No pages' : '暂无页面选项'} />
          </SelectTrigger>
          <SelectContent position="popper" className="soybean-ui border-border">
            {data.pages.map((page) => (
              <SelectItem key={page.value} value={page.value}>
                {english ? page.en : page.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <ul
        data-testid="menu-auth-tree"
        className="h-[280px] min-h-0 overflow-y-auto overscroll-contain rounded-md border border-border p-2"
      >
        {data.nodes.length ? (
          branch(null)
        ) : (
          <li data-testid="menu-auth-empty" className="py-10 text-center">
            {english ? 'No menus' : '暂无菜单'}
          </li>
        )}
      </ul>
    </>
  )
}

type AuthProps = Props & {
  request: AuthRequest
  active: RefObject<AuthRequest | null>
  close: () => void
  opener: HTMLElement | null
}

function AuthModal({ request, active, english, identityKey, close, opener }: AuthProps) {
  const menu = request.type === 'menu'
  const submitting = useRef(false)
  const [change, setChange] = useState<AuthChange>()
  const list = useQuery({
    queryKey: ['role-permissions', identityKey, request],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      const { data, response } = await fetchClient.GET(permissions, {
        params: { query: request },
        signal,
      })
      if (!data) throw new Error(String(response.status))
      if (signal.aborted || !isCurrentRoleAuthResponse(active.current, data)) {
        throw new DOMException('Superseded request', 'AbortError')
      }
      return data
    },
  })
  const save = useMutation({
    mutationFn: async (draft: AuthChange) => {
      if (!isCurrentRoleAuthResponse(active.current, request) || draft.type !== request.type) {
        throw new DOMException('Superseded request', 'AbortError')
      }
      const { data, response } = await fetchClient.PUT(permissions, {
        body: { ...request, ...draft },
      })
      if (!data) throw new Error(String(response.status))
      if (!isCurrentRoleAuthResponse(request, data))
        throw new Error('Unexpected permission response')
      return data
    },
  })
  const data = list.data
  const unavailable =
    !data ||
    (data.type === 'menu' ? !data.nodes.length || !data.pages.length : !data.buttons.length)
  function confirm() {
    if (
      !data ||
      unavailable ||
      submitting.current ||
      !isCurrentRoleAuthResponse(active.current, data)
    )
      return
    submitting.current = true
    const draft =
      change ??
      (data.type === 'menu'
        ? ({ type: 'menu', home: data.home, menuIds: data.menuIds } as const)
        : ({ type: 'button', buttonIds: data.buttonIds } as const))
    save.mutate(draft, {
      onError: () => {
        submitting.current = false
      },
      onSuccess: (response) => {
        if (!isCurrentRoleAuthResponse(active.current, response)) return
        toast.success(english ? 'Permissions saved' : '权限保存成功', { position: 'top-center' })
        close()
      },
    })
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="soybean-ui fixed inset-0 z-50 bg-foreground/30 dark:bg-muted/70" />
        <Dialog.Content
          data-testid={menu ? 'menu-auth-modal' : 'button-auth-modal'}
          data-role-id={request.roleId}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            opener?.focus({ preventScroll: true })
          }}
          className="soybean-ui fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[480px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg border border-border bg-card p-6 text-sm text-card-foreground shadow-lg"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-medium">
              {menu
                ? english
                  ? 'Edit menu permissions'
                  : '编辑菜单权限'
                : english
                  ? 'Edit button permissions'
                  : '编辑按钮权限'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={english ? 'Close' : '关闭'}
                disabled={save.isPending}
              >
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {list.isError ? (
            <div role="alert" className="flex h-[280px] flex-col items-center justify-center gap-3">
              {english ? 'Failed to load permissions' : '权限加载失败'}
              <Button variant="outline" onClick={() => void list.refetch()}>
                {english ? 'Retry' : '重试'}
              </Button>
            </div>
          ) : !data ? (
            <div
              role="status"
              data-testid={menu ? 'menu-auth-loading' : 'button-auth-loading'}
              className="grid h-[280px] place-items-center text-muted-foreground"
            >
              {english ? 'Loading…' : '加载中…'}
            </div>
          ) : data.type === 'menu' ? (
            <MenuEditor
              english={english}
              data={data}
              change={change}
              saving={save.isPending}
              onChange={setChange}
            />
          ) : (
            <div
              data-testid="button-auth-list"
              className="h-[280px] min-h-0 overflow-y-auto overscroll-contain rounded-md border border-border p-2"
            >
              {data.buttons.length === 0 && (
                <output data-testid="button-auth-empty" className="block py-10 text-center">
                  {english ? 'No buttons available for this role' : '当前角色暂无可授权按钮'}
                </output>
              )}
              {data.buttons.map(({ id, code, label }) => {
                const ids = change?.type === 'button' ? change.buttonIds : data.buttonIds
                return (
                  <Label
                    key={id}
                    className="flex h-9 cursor-pointer rounded-md px-2 font-normal hover:bg-muted"
                  >
                    <Checkbox
                      data-testid="button-auth-checkbox"
                      data-button-id={id}
                      data-code={code}
                      disabled={save.isPending}
                      checked={ids.includes(id)}
                      onCheckedChange={(value) =>
                        setChange({
                          type: 'button',
                          buttonIds: toggleButtonPermission(ids, id, value === true),
                        })
                      }
                    />
                    {label}
                    <span className="ml-auto text-xs text-muted-foreground">{code}</span>
                  </Label>
                )
              })}
            </div>
          )}
          {save.isError && (
            <p role="alert" className="text-destructive">
              {english ? 'Save failed. Try again.' : '保存失败，请重试'}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Dialog.Close asChild>
              <Button
                variant="outline"
                className={disabledStyle}
                disabled={save.isPending}
                data-testid={menu ? 'menu-auth-cancel' : 'button-auth-cancel'}
              >
                {english ? 'Cancel' : '取消'}
              </Button>
            </Dialog.Close>
            <Button
              data-testid={menu ? 'menu-auth-confirm' : 'button-auth-confirm'}
              className={disabledStyle}
              disabled={unavailable || save.isPending}
              onClick={confirm}
            >
              {english ? 'Confirm' : '确认'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

const formSchema = z
  .object({
    id: z.number().nullable(),
    roleName: z.string().trim(),
    roleCode: z.string().trim(),
    status: z.enum(['1', '2']).nullable(),
    roleDesc: z.string().trim(),
  })
  .superRefine((value, ctx) => {
    for (const [key, message] of Object.entries(validateRoleDraft(value))) {
      ctx.addIssue({ code: 'custom', path: [key], message })
    }
  })

type DrawerProps = Props & {
  row?: RoleRow
  saving: boolean
  isIdle: () => boolean
  onSave: (draft: Draft) => void
  close: () => void
  restore: (event: Event) => void
  sequence: RefObject<number>
}

function RoleDrawer({
  row,
  english,
  saving,
  isIdle,
  onSave,
  close,
  restore,
  identityKey,
  sequence,
}: DrawerProps) {
  const names = labels(english)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({
    defaultValues: createRoleDraft(row),
    resolver: zodResolver(formSchema),
  })
  const active = useRef<AuthRequest | null>(null)
  const validating = useRef(false)
  const [modal, setModal] = useState<{ request: AuthRequest; opener: HTMLElement }>()
  function openAuth(type: AuthRequest['type'], opener: HTMLElement) {
    if (!row || active.current || validating.current || !isIdle()) return
    const request = { roleId: row.id, type, requestId: ++sequence.current }
    active.current = request
    setModal({ request, opener })
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !modal && !active.current) close()
      }}
    >
      <SheetContent
        data-testid="role-drawer"
        data-role-id={row?.id}
        aria-describedby={undefined}
        onCloseAutoFocus={restore}
        className="soybean-ui w-[360px] max-w-full gap-0 border-border text-foreground sm:max-w-[360px]"
      >
        <SheetHeader className="border-b border-border px-6">
          <SheetTitle className="text-lg font-medium">
            {row ? (english ? 'Edit role' : '编辑角色') : english ? 'Add role' : '新增角色'}
          </SheetTitle>
        </SheetHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          noValidate
          onSubmit={async (event) => {
            event.preventDefault()
            if (validating.current || active.current || !isIdle()) return
            // The resolver can yield before a mutation exists.
            validating.current = true
            const form = event.currentTarget
            try {
              await handleSubmit((draft) => {
                if (form.isConnected && draft.id === (row?.id ?? null)) onSave(draft)
              })()
            } finally {
              validating.current = false
            }
          }}
        >
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-5 px-6 py-5 text-sm">
              {textFields.map(({ key, form }) => (
                <div key={key}>
                  <Label htmlFor={form} className="mb-2 gap-1 font-normal">
                    {names[key]}
                    <span aria-hidden="true" className="text-destructive">
                      *
                    </span>
                  </Label>
                  <Input
                    id={form}
                    data-testid={form}
                    required
                    disabled={saving}
                    aria-invalid={!!errors[key]}
                    aria-describedby={errors[key] ? form + '-error' : undefined}
                    className="h-[34px] text-sm disabled:opacity-100"
                    {...register(key)}
                    placeholder={
                      english ? 'Enter ' + names[key].toLowerCase() : '请输入' + names[key]
                    }
                  />
                  {errors[key] && (
                    <p role="alert" id={form + '-error'} className="mt-1 text-destructive">
                      {english ? names[key] + ' is required' : errors[key].message}
                    </p>
                  )}
                </div>
              ))}
              <div>
                <Label id="role-status-label" className="mb-2 gap-1 font-normal">
                  {names.status}
                  <span aria-hidden="true" className="text-destructive">
                    *
                  </span>
                </Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <div
                      data-testid="role-form-status"
                      role="radiogroup"
                      aria-labelledby="role-status-label"
                      aria-required="true"
                      aria-invalid={!!errors.status}
                      aria-describedby={errors.status ? 'role-status-error' : undefined}
                      className="flex h-[34px] items-center gap-5"
                    >
                      {(['1', '2'] as const).map((value) => (
                        <Label key={value} className="cursor-pointer font-normal">
                          <input
                            type="radio"
                            value={value}
                            name={field.name}
                            checked={field.value === value}
                            ref={value === '1' ? field.ref : undefined}
                            disabled={saving}
                            onChange={() => field.onChange(value)}
                            onBlur={field.onBlur}
                            className="size-4 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                          />
                          {statusLabel(value, english)}
                        </Label>
                      ))}
                    </div>
                  )}
                />
                {errors.status && (
                  <p id="role-status-error" role="alert" className="mt-1 text-destructive">
                    {english ? 'Status is required' : errors.status.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="role-description" className="mb-2 font-normal">
                  {names.roleDesc}
                </Label>
                <textarea
                  id="role-description"
                  data-testid="role-form-description"
                  {...register('roleDesc')}
                  rows={3}
                  disabled={saving}
                  placeholder={english ? 'Enter description' : '请输入角色描述'}
                  className="w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-input/30"
                />
              </div>
              {row && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    data-testid="role-menu-auth"
                    disabled={saving}
                    className={cn(primaryOutline, disabledStyle, 'h-[34px]')}
                    onClick={(event) => openAuth('menu', event.currentTarget)}
                  >
                    {english ? 'Menu permissions' : '菜单权限'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    data-testid="role-button-auth"
                    disabled={saving}
                    className={cn(primaryOutline, disabledStyle, 'h-[34px]')}
                    onClick={(event) => openAuth('button', event.currentTarget)}
                  >
                    {english ? 'Button permissions' : '按钮权限'}
                  </Button>
                </div>
              )}
            </div>
          </ScrollArea>
          <SheetFooter className="flex-row justify-end gap-3 border-t border-border px-6">
            <Button
              type="button"
              variant="outline"
              className={disabledStyle}
              data-testid="role-drawer-cancel"
              disabled={saving}
              onClick={() => {
                if (!active.current) close()
              }}
            >
              {english ? 'Cancel' : '取消'}
            </Button>
            <Button
              type="submit"
              className={disabledStyle}
              data-testid="role-drawer-confirm"
              disabled={saving}
            >
              {english ? 'Confirm' : '确认'}
            </Button>
          </SheetFooter>
        </form>
        {modal && (
          <AuthModal
            key={modal.request.requestId}
            {...modal}
            english={english}
            identityKey={identityKey}
            active={active}
            close={() => {
              if (active.current !== modal.request) return
              active.current = null
              setModal(undefined)
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

type Overlay = { type: 'drawer'; row?: RoleRow } | { type: 'delete'; ids: number[]; name?: string }
type Change = { type: 'save'; draft: Draft } | { type: 'delete'; ids: number[] }

async function changeRoles(command: Change) {
  if (command.type === 'delete') {
    const { data, response } = await fetchClient.DELETE(endpoint, { body: { ids: command.ids } })
    if (!data) throw new Error(String(response.status))
    return { type: command.type, ids: command.ids, deleted: data.deletedCount }
  }
  const { id, status, ...rest } = command.draft
  if (!status) throw new Error('Missing role status')
  const result =
    id === null
      ? await fetchClient.POST(endpoint, { body: { ...rest, status } })
      : await fetchClient.PUT(endpoint, { body: { ...rest, status, id } })
  if (!result.data) throw new Error(String(result.response.status))
  return { type: command.type, adding: id === null, row: result.data }
}

function roleColumns(
  english: boolean,
  offset: number,
  open: (overlay: Overlay) => void,
): ColumnDef<RoleRow>[] {
  const names = labels(english)
  return columnKeys.map((key): ColumnDef<RoleRow> => {
    const column = { id: key, size: getScrollX([key]), header: names[key] }
    if (key === 'selection')
      return {
        ...column,
        header: ({ table }) => (
          <Checkbox
            data-testid="role-select-all"
            className={mixedCheck}
            aria-label={english ? 'Select page' : '全选本页'}
            disabled={!table.options.data.length}
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() ? 'indeterminate' : false)
            }
            onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked === true)}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            data-testid="role-row-select"
            className="align-middle"
            aria-label={(english ? 'Select ' : '选择') + row.original.roleName}
            checked={row.getIsSelected()}
            onCheckedChange={(checked) => row.toggleSelected(checked === true)}
          />
        ),
      }
    return {
      ...column,
      cell: ({ row }) => {
        const role = row.original
        switch (key) {
          case 'index':
            return offset + row.index + 1
          case 'status':
            return (
              <Badge
                variant="outline"
                className={cn(
                  'rounded-sm border-current/30 text-sm font-normal',
                  role.status === '1'
                    ? 'bg-secondary text-secondary-foreground'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {statusLabel(role.status, english)}
              </Badge>
            )
          case 'operate':
            return (
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className={cn(primaryOutline, 'px-2')}
                  data-testid="role-edit"
                  onClick={() => open({ type: 'drawer', row: role })}
                >
                  {english ? 'Edit' : '编辑'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className={cn(deleteOutline, 'px-2')}
                  data-testid="role-delete"
                  onClick={() => open({ type: 'delete', ids: [role.id], name: role.roleName })}
                >
                  {english ? 'Delete' : '删除'}
                </Button>
              </div>
            )
          default: {
            const text = role[key]
            if (!text) return '—'
            return (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="block truncate" tabIndex={0} title={text}>
                    {text}
                  </span>
                </TooltipTrigger>
                <TooltipContent className="soybean-ui max-w-72 wrap-anywhere">
                  {text}
                </TooltipContent>
              </Tooltip>
            )
          }
        }
      },
    }
  })
}

function Pagination({
  english,
  current,
  size,
  total,
  navigate,
}: Locale & {
  current: number
  size: number
  total: number
  navigate: (current: number, size: number) => void
}) {
  const count = Math.max(1, Math.ceil(total / size))
  const start = Math.max(1, Math.min(current - 2, count - 4))
  const mobile = Math.max(1, Math.min(current - 1, count - 2))
  return (
    <nav
      data-testid="role-pagination"
      aria-label={english ? 'Role pages' : '角色分页'}
      className="flex flex-wrap items-center justify-end gap-1 text-sm tabular-nums sm:gap-2"
    >
      <span className="text-muted-foreground max-sm:sr-only">
        {english ? total + ' roles' : '共 ' + total + ' 条'}
      </span>
      <Button
        variant="outline"
        size="icon-sm"
        className={disabledStyle}
        aria-label={english ? 'Previous page' : '上一页'}
        disabled={current <= 1}
        onClick={() => navigate(current - 1, size)}
      >
        <ChevronLeft />
      </Button>
      {Array.from({ length: Math.min(count, 5) }, (_, index) => start + index).map((page) => (
        <Button
          key={page}
          size="icon-sm"
          variant={current === page ? 'outline' : 'ghost'}
          aria-current={current === page ? 'page' : undefined}
          className={cn(
            current === page && 'border-primary text-primary dark:border-primary',
            (page < mobile || page > mobile + 2) && 'max-sm:hidden',
          )}
          onClick={() => navigate(page, size)}
        >
          {page}
        </Button>
      ))}
      <Button
        variant="outline"
        size="icon-sm"
        className={disabledStyle}
        aria-label={english ? 'Next page' : '下一页'}
        disabled={current >= count}
        onClick={() => navigate(current + 1, size)}
      >
        <ChevronRight />
      </Button>
      <Select value={String(size)} onValueChange={(value) => navigate(1, Number(value))}>
        <SelectTrigger size="sm" aria-label={english ? 'Page size' : '每页条数'}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="soybean-ui border-border" position="popper">
          {[10, 15, 20, 25, 30].map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n}
              {english ? ' / page' : ' 条/页'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </nav>
  )
}

function useRoles(identityKey: string) {
  const search = useLocation({ select: (location) => location.searchStr })
  const [query, setQuery] = useState<RoleQuery>({ current: 1, size: 10 })
  const [revision, setRevision] = useState(0)
  const mock500 =
    !import.meta.env.VITE_API_BASE &&
    revision === 0 &&
    new URLSearchParams(search).get('mock500') === '1'
  const list = useQuery({
    queryKey: ['manage-roles', identityKey, query, revision, mock500],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const { data, response } = await fetchClient.GET(endpoint, {
        params: { query: mock500 ? { ...query, mock500: 1 } : query },
        signal,
      })
      if (!data) throw new Error(String(response.status))
      return data
    },
  })
  function load(next = query) {
    setQuery(next)
    setRevision((value) => value + 1)
  }
  return { query, list, load }
}

const emptyRecords: RoleRow[] = []
export function RolePage({ english, identityKey }: Props) {
  const { query, list, load } = useRoles(identityKey)
  const [overlay, setOverlay] = useState<Overlay>()
  // Object identity distinguishes separate visits to the same role, even before React commits.
  const session = useRef<{ overlay: Overlay; pending: boolean } | null>(null)
  const open = useCallback((next: Overlay) => {
    if (session.current) return
    session.current = { overlay: next, pending: false }
    setOverlay(next)
  }, [])
  const [selection, setSelection] = useState<RowSelectionState>({})
  const [hidden, setHidden] = useState<ColumnKey[]>([])
  const opener = useRef<HTMLElement | null>(null)
  const sequence = useRef(0)
  const mutation = useMutation({ mutationFn: changeRoles })
  const ids = Object.keys(selection)
    .filter((key) => selection[key])
    .map(Number)
  const visible = columnKeys.filter((key) => !hidden.includes(key))
  const minWidth = getScrollX(visible)
  const flexible = (
    ['roleDesc', 'roleName', 'roleCode', 'status', 'index', 'selection'] as const
  ).find((key) => visible.includes(key))
  const { current, size } = query
  const total = list.data?.total ?? 0
  const names = labels(english)
  const offset = (current - 1) * size
  const columns = useMemo(() => roleColumns(english, offset, open), [english, offset, open])
  const table = useReactTable({
    columns,
    data: list.data?.records ?? emptyRecords,
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    state: {
      rowSelection: selection,
      columnVisibility: Object.fromEntries(hidden.map((key) => [key, false])),
    },
    onRowSelectionChange: setSelection,
  })
  function restore(event: Event) {
    event.preventDefault()
    opener.current?.focus({ preventScroll: true })
  }
  function isIdle() {
    const currentSession = session.current
    return currentSession !== null && currentSession.overlay === overlay && !currentSession.pending
  }
  function close() {
    if (!isIdle()) return
    session.current = null
    setOverlay(undefined)
  }
  function apply(command: Change) {
    const currentSession = session.current
    if (!currentSession || !isIdle()) return
    currentSession.pending = true
    mutation.mutate(command, {
      onError: () => {
        currentSession.pending = false
        toast.error(english ? 'Unable to save changes. Try again.' : '操作失败，请重试', {
          position: 'top-center',
        })
      },
      onSuccess: (result) => {
        if (session.current !== currentSession) return
        // An edited row can leave the filtered set just like a deleted row.
        const removed =
          result.type === 'delete'
            ? result.deleted
            : Number(!result.adding && !matchesRole(result.row, query))
        let page = Math.max(1, Math.min(current, Math.ceil((total - removed) / size)))
        if (result.type === 'delete') {
          setSelection(
            Object.fromEntries(
              ids.filter((id) => !result.ids.includes(id)).map((id) => [id, true]),
            ),
          )
          toast.success(english ? 'Deleted' : '删除成功', { position: 'top-center' })
        } else {
          const adding = result.adding
          if (adding) page = 1
          setSelection({})
          toast.success(english ? 'Saved' : adding ? '新增成功' : '修改成功', {
            position: 'top-center',
          })
        }
        currentSession.pending = false
        close()
        load({ ...query, current: page })
      },
    })
  }
  const refresh = english ? 'Refresh' : '刷新'
  const settings = english ? 'Columns' : '列设置'
  return (
    <section
      data-testid="manage-role-page"
      className="flex min-w-0 flex-col gap-4 sm:h-[calc(100dvh-180px)] sm:min-h-[500px]"
    >
      <RoleSearch
        english={english}
        submit={(filters) => {
          setSelection({})
          load({ ...buildRoleQuery(filters), current: 1, size })
        }}
      />
      <Card
        data-testid="role-list"
        className="min-h-0 min-w-0 gap-3 border-0 px-4 py-3 sm:flex-1"
        onClickCapture={(event) => {
          if (event.target instanceof Element) opener.current = event.target.closest('button')
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-base font-medium">{english ? 'Role list' : '角色列表'}</h1>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <Button
              data-testid="role-add"
              variant="outline"
              size="sm"
              className={primaryOutline}
              onClick={() => open({ type: 'drawer' })}
            >
              <Plus />
              {english ? 'Add' : '新增'}
            </Button>
            <Button
              data-testid="role-batch-delete"
              variant="outline"
              size="sm"
              className={deleteOutline}
              disabled={!ids.length || !list.data}
              onClick={() => open({ type: 'delete', ids })}
            >
              <Trash2 />
              {english ? 'Delete selected' : '批量删除'}
            </Button>
            <Button
              data-testid="role-refresh"
              aria-label={refresh}
              variant="outline"
              size="sm"
              className="h-7 border-input"
              onClick={() => {
                setSelection({})
                load()
              }}
            >
              <RefreshCw className={cn(list.isFetching && 'animate-spin')} />
              <span className="hidden sm:inline">{refresh}</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  data-testid="role-column-settings"
                  aria-label={settings}
                  variant="outline"
                  size="sm"
                  className="h-7 border-input"
                >
                  <Settings />
                  <span className="hidden sm:inline">{settings}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="soybean-ui w-44 border-border">
                {columnKeys.map(
                  (key) =>
                    key !== 'selection' && (
                      <DropdownMenuCheckboxItem
                        key={key}
                        checked={!hidden.includes(key)}
                        onSelect={(event) => event.preventDefault()}
                        onCheckedChange={(checked) =>
                          setHidden(
                            checked ? hidden.filter((item) => item !== key) : [...hidden, key],
                          )
                        }
                      >
                        {names[key]}
                      </DropdownMenuCheckboxItem>
                    ),
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {list.isError ? (
          <div
            data-testid="role-error"
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-sm"
          >
            <CircleAlert className="size-9 text-destructive" />
            {english ? 'Could not load roles' : '角色列表加载失败'} ({list.error.message})
            <Button data-testid="role-retry" onClick={() => load()}>
              {english ? 'Retry' : '重试'}
            </Button>
          </div>
        ) : !list.data ? (
          <div
            role="status"
            aria-label={english ? 'Loading roles' : '正在加载角色'}
            className="space-y-2 overflow-hidden"
          >
            {Array.from({ length: size }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (
          <>
            <div
              data-testid="role-table-scroll"
              className="isolate min-h-0 w-full overflow-auto overscroll-x-contain rounded-md border border-border sm:flex-1"
            >
              <table
                data-testid="role-table"
                style={{ minWidth }}
                className="w-full table-fixed border-separate border-spacing-0 text-center text-sm whitespace-nowrap"
              >
                <colgroup>
                  {visible.map((key) => (
                    <col
                      key={key}
                      style={{ width: key === flexible ? undefined : getScrollX([key]) }}
                    />
                  ))}
                </colgroup>
                <thead>
                  {table.getHeaderGroups().map((group) => (
                    <tr key={group.id}>
                      {group.headers.map((header) => (
                        <th
                          key={header.id}
                          data-column={header.column.id}
                          scope="col"
                          className="sticky top-0 z-10 h-10 border-b border-border bg-muted px-1 font-medium"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      data-row-id={row.id}
                      aria-selected={row.getIsSelected()}
                      className="group"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td
                          key={cell.id}
                          data-column={cell.column.id}
                          className="h-[42px] border-b border-border bg-card px-1 group-hover:bg-muted group-aria-selected:bg-secondary"
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!total && (
                <div
                  data-testid="role-empty"
                  className="sticky left-0 flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground"
                >
                  <Inbox className="size-10" />
                  {english ? 'No roles (0 results)' : '暂无数据（0 条数据）'}
                </div>
              )}
            </div>
            <Pagination
              current={current}
              size={size}
              total={total}
              english={english}
              navigate={(page, limit) => load({ ...query, current: page, size: limit })}
            />
          </>
        )}
      </Card>
      {overlay?.type === 'drawer' && (
        <RoleDrawer
          key={overlay.row?.id ?? 'create'}
          row={overlay.row}
          english={english}
          identityKey={identityKey}
          sequence={sequence}
          saving={mutation.isPending}
          isIdle={isIdle}
          onSave={(draft) => apply({ type: 'save', draft })}
          close={close}
          restore={restore}
        />
      )}
      {overlay?.type === 'delete' && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open && !mutation.isPending) close()
          }}
        >
          <AlertDialogContent
            className="soybean-ui border-border text-foreground"
            onCloseAutoFocus={restore}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{english ? 'Delete roles?' : '确认删除角色？'}</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere">
                {overlay.name ??
                  (english
                    ? overlay.ids.length + ' selected roles'
                    : '已选择 ' + overlay.ids.length + ' 个角色')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={mutation.isPending} className={disabledStyle}>
                {english ? 'Cancel' : '取消'}
              </AlertDialogCancel>
              <AlertDialogAction
                data-testid="role-delete-confirm"
                className={disabledStyle}
                disabled={mutation.isPending}
                onClick={(event) => {
                  event.preventDefault()
                  apply(overlay)
                }}
              >
                {english ? 'Confirm' : '确认'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  )
}
