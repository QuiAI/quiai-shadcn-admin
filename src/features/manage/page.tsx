import { useMutation, useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import {
  createTable,
  flexRender,
  getCoreRowModel,
  type Column,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  GripVertical,
  Inbox,
  Pin,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
} from 'lucide-react'
import { Popover } from 'radix-ui'
import { useCallback, useMemo, useReducer, useRef, useState } from 'react'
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
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn, fetchClient } from '@/sdk'
import {
  buildUserQuery,
  getScrollX,
  getUserRowIndex,
  isCurrentUserRequest,
  resolveUserDeleteIds,
  resolveUserPageAfterDelete,
  updateUserColumns,
  userFields,
  type UserDraft,
  type UserQuery,
  type UserRow,
} from './logic'
import { UserDrawer, UserSearch, userLabels, userOptions } from './user'

interface ManageProps {
  section: 'user' | 'role' | 'menu'
  identityKey: string
  title: string
  english: boolean
  accounts: { username: string; code: string; name: string }[]
  links: { label: string; path: string }[]
}

export function ManagePage({ section, identityKey, title, english, accounts, links }: ManageProps) {
  if (section === 'user') {
    return (
      <UserDirectory
        key={identityKey}
        identityKey={identityKey}
        english={english}
        accounts={accounts}
      />
    )
  }
  const role = english ? 'Role' : '角色名称'
  const views = {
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

const selectionWidth = 48
const operateWidth = 130
const columnWidths: Record<string, number> = {
  index: 64,
  userName: 100,
  userGender: 100,
  nickName: 100,
  userPhone: 120,
  userEmail: 200,
  status: 100,
  operate: operateWidth,
}
const initialColumns = ['index', ...userFields, 'operate'].map((key) => ({
  key,
  visible: true,
  fixed: null,
}))
type Columns = ReturnType<typeof updateUserColumns>
type ColumnAction = Parameters<typeof updateUserColumns>[1]
type SizedColumns = (Columns[number] & { width: number })[]
type Pinning = { left: string[]; right: string[] }
const primaryOutline = 'h-7 border-primary text-primary dark:border-primary'
const deleteOutline =
  'h-7 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive dark:border-destructive'
const mixedCheck =
  'data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground data-[state=indeterminate]:after:absolute data-[state=indeterminate]:after:h-0.5 data-[state=indeterminate]:after:w-2.5 data-[state=indeterminate]:after:bg-current data-[state=indeterminate]:[&_svg]:hidden relative inline-grid place-items-center'

function ColumnSettings({
  columns,
  columnPinning,
  dispatch,
  english,
}: {
  columns: Columns
  columnPinning: Pinning
  dispatch: (action: ColumnAction) => void
  english: boolean
}) {
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState<string>()
  const count = columns.filter((column) => column.visible).length
  const labels: Record<string, string> = userLabels(english)
  const title = english ? 'Columns' : '列设置'
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          variant="outline"
          size="sm"
          data-testid="user-column-settings"
          className="h-7 border-input"
          aria-label={title}
        >
          <Settings />
          <span className="hidden sm:inline">{title}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          data-testid="user-column-popover"
          aria-label={title}
          className="soybean-ui z-50 max-h-(--radix-popover-content-available-height) w-52 overflow-y-auto rounded-md border border-border bg-popover p-2 text-sm text-popover-foreground shadow-lg"
        >
          <Label className="mb-1 h-10 cursor-pointer border-b border-border pl-8">
            <Checkbox
              data-testid="user-column-select-all"
              className={mixedCheck}
              checked={count === columns.length ? true : count ? 'indeterminate' : false}
              onCheckedChange={(checked) =>
                dispatch({ type: 'toggleAll', visible: checked === true })
              }
            />
            {english ? 'Select all' : '全选'}
          </Label>
          {columns.map(({ key, visible, fixed }, index) => {
            const paused = fixed && !columnPinning[fixed].includes(key)
            const pauseReason = visible
              ? english
                ? 'Pin paused (too narrow)'
                : '固定暂停 · 宽度不足'
              : english
                ? 'Pin paused (column hidden)'
                : '固定暂停 · 列已隐藏'
            const pin =
              fixed === 'left'
                ? english
                  ? 'Pin right'
                  : '右固定'
                : fixed === 'right'
                  ? english
                    ? 'Unpin'
                    : '取消固定'
                  : english
                    ? 'Pin left'
                    : '左固定'
            const pinTitle = paused ? `${pauseReason} · ${pin}` : pin
            const move = (overKey?: string) => {
              if (overKey && key !== overKey) dispatch({ type: 'move', activeKey: key, overKey })
            }
            return (
              <div
                key={key}
                data-testid="user-column-item"
                data-column-key={key}
                className={cn(
                  'flex min-h-9 items-center rounded-sm hover:bg-accent',
                  paused && 'py-1',
                  target === key && 'bg-accent ring-1 ring-ring',
                )}
              >
                <Button
                  data-testid="user-column-drag-handle"
                  variant="ghost"
                  size="icon-sm"
                  className="touch-none cursor-grab active:cursor-grabbing"
                  aria-label={
                    (english ? 'Move with up/down arrows: ' : '拖动或按上下键移动') + labels[key]
                  }
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                    event.preventDefault()
                    move(columns[index + (event.key === 'ArrowUp' ? -1 : 1)]?.key)
                  }}
                  onPointerDown={(event) => {
                    if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId)
                  }}
                  onPointerMove={(event) => {
                    if (event.currentTarget.hasPointerCapture(event.pointerId))
                      setTarget(columnAt(event.clientX, event.clientY))
                  }}
                  onPointerUp={(event) => {
                    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
                    setTarget(undefined)
                    move(columnAt(event.clientX, event.clientY))
                  }}
                  onLostPointerCapture={() => setTarget(undefined)}
                >
                  <GripVertical />
                </Button>
                <Label className="flex-1 cursor-pointer self-stretch font-normal">
                  <Checkbox
                    data-testid="user-column-toggle"
                    checked={visible}
                    onCheckedChange={() => dispatch({ type: 'toggle', key })}
                  />
                  <span>
                    {labels[key]}
                    {paused && (
                      <span className="block text-xs whitespace-normal text-muted-foreground">
                        {pauseReason}
                      </span>
                    )}
                  </span>
                </Label>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  data-testid="user-column-pin"
                  data-fixed={fixed ?? 'none'}
                  data-paused={paused || undefined}
                  className={fixed && !paused ? 'text-primary' : 'text-muted-foreground'}
                  title={pinTitle}
                  aria-label={pinTitle + ' ' + labels[key]}
                  disabled={!visible}
                  onClick={() => dispatch({ type: 'pin', key })}
                >
                  <Pin
                    className={cn(
                      fixed && !paused && 'fill-current',
                      fixed === 'left' && '-rotate-90',
                      fixed === 'right' && 'rotate-90',
                    )}
                  />
                </Button>
              </div>
            )
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function columnAt(x: number, y: number) {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-column-key]')?.dataset
    .columnKey
}

function columnPosition(column: Column<UserRow>) {
  const side = column.getIsPinned()
  if (side === 'left') return { left: column.getStart('left') }
  if (side === 'right') return { right: column.getAfter('right') }
}

function useColumnLayout(columns: Columns) {
  const [viewportWidth, setViewportWidth] = useState(0)
  const observeViewport = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    const measure = () => setViewportWidth(node.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const sized = useMemo(
    () => columns.map((column) => ({ ...column, width: columnWidths[column.key] ?? 100 })),
    [columns],
  )
  const minWidth = getScrollX(sized, selectionWidth)
  const columnPinning = useMemo(() => {
    const pins: Pinning = { left: [], right: [] }
    // Keep actions accessible even when only the selection column fits beside them.
    const actionSide =
      viewportWidth >= operateWidth + selectionWidth
        ? sized.find((column) => column.key === 'operate' && column.visible)?.fixed
        : null
    let remaining = viewportWidth - (actionSide ? operateWidth : 0)
    // During horizontal scrolling, reserve a full action cell before adding other pins.
    if (viewportWidth < minWidth) remaining -= operateWidth
    for (const { key, visible, fixed, width } of sized) {
      if (!visible || !fixed || key === 'operate' || width > remaining) continue
      pins[fixed].push(key)
      remaining -= width
    }
    if (actionSide === 'left') pins.left.unshift('operate')
    if (actionSide === 'right') pins.right.push('operate')
    return pins
  }, [sized, viewportWidth, minWidth])
  return { sized, minWidth, columnPinning, observeViewport }
}

function tableColumns(
  sized: SizedColumns,
  query: UserQuery,
  english: boolean,
  open: (overlay: Overlay) => void,
) {
  const labels: Record<string, string> = userLabels(english)
  const options = userOptions(english)
  const definitions: ColumnDef<UserRow>[] = [
    {
      id: 'selection',
      size: selectionWidth,
      header: ({ table }) => (
        <Checkbox
          data-testid="user-select-all"
          className={mixedCheck}
          aria-label={english ? 'Select page' : '全选本页'}
          disabled={!table.options.data.length}
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() ? 'indeterminate' : false)
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          data-testid="user-row-select"
          aria-label={(english ? 'Select ' : '选择') + row.original.userName}
          className="align-middle"
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value === true)}
        />
      ),
    },
  ]
  for (const { key, width } of sized) {
    definitions.push({
      id: key,
      size: width,
      header: labels[key],
      cell: ({ row }) => {
        const user = row.original
        switch (key) {
          case 'index':
            return (
              <span data-testid="user-row-index">
                {getUserRowIndex(query.current, query.size, row.index)}
              </span>
            )
          case 'userGender':
          case 'status': {
            const value = user[key]
            const option = options[key].find((item) => item.value === value)
            if (!option) return '—'
            return (
              <Badge
                variant="outline"
                className={cn(
                  'rounded-sm border-current/30 text-sm font-normal',
                  key === 'status'
                    ? value === '1'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : value === '1'
                      ? 'bg-primary/10 text-primary'
                      : 'bg-destructive/10 text-destructive',
                )}
              >
                {option.label}
              </Badge>
            )
          }
          case 'userEmail':
            return (
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  data-testid="user-row-email"
                  className="block w-full truncate rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {user.userEmail || '—'}
                </TooltipTrigger>
                <TooltipContent className="soybean-ui max-w-72 wrap-anywhere">
                  {user.userEmail || '—'}
                </TooltipContent>
              </Tooltip>
            )
          case 'operate':
            return (
              <div className="flex justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="user-row-edit"
                  className={cn(primaryOutline, 'px-2')}
                  onClick={() => open({ type: 'drawer', row: user })}
                >
                  {english ? 'Edit' : '编辑'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="user-row-delete"
                  className={cn(deleteOutline, 'px-2')}
                  onClick={() =>
                    open({
                      type: 'delete',
                      target: { mode: 'single', id: user.id },
                      name: user.userName,
                    })
                  }
                >
                  {english ? 'Delete' : '删除'}
                </Button>
              </div>
            )
          case 'userName':
          case 'nickName':
          case 'userPhone':
            return (
              <span className="block truncate" title={user[key]}>
                {user[key] || '—'}
              </span>
            )
          default:
            return null
        }
      },
    })
  }
  return definitions
}

function UserTable({
  records,
  layout,
  query,
  english,
  selected,
  setSelected,
  open,
}: {
  records: UserRow[]
  layout: ReturnType<typeof useColumnLayout>
  query: UserQuery
  english: boolean
  selected: RowSelectionState
  setSelected: React.Dispatch<React.SetStateAction<RowSelectionState>>
  open: (overlay: Overlay) => void
}) {
  const { sized, minWidth, columnPinning, observeViewport } = layout
  const definitions = useMemo(
    () => tableColumns(sized, query, english, open),
    [sized, query, english, open],
  )
  const table = useMemo(() => {
    // Keep each render's table model in sync with the controlled selection and layout.
    const model = createTable<UserRow>({
      data: records,
      columns: definitions,
      getRowId: (row) => String(row.id),
      getCoreRowModel: getCoreRowModel(),
      manualPagination: true,
      renderFallbackValue: null,
      state: {},
      onStateChange: () => {},
      onRowSelectionChange: setSelected,
    })
    model.setOptions((options) => ({
      ...options,
      state: {
        ...model.initialState,
        rowSelection: selected,
        columnVisibility: Object.fromEntries(sized.map((column) => [column.key, column.visible])),
        columnPinning,
      },
    }))
    return model
  }, [records, definitions, selected, sized, columnPinning, setSelected])
  const headers = table.getHeaderGroups()[0]?.headers ?? []
  // Only an unpinned column absorbs spare space. Sticky offsets stay in table pixels.
  const flexible = ['userEmail', 'nickName', 'userName', 'selection'].find((key) =>
    headers.some(({ column }) => column.id === key && !column.getIsPinned()),
  )
  return (
    <div
      id="table"
      ref={observeViewport}
      data-testid="user-table-scroll"
      className={cn(
        'isolate w-full overflow-auto overscroll-x-contain rounded-md border border-border',
        // 11 × 40px plus borders. The shell, expanded search and list controls use 458px.
        records.length > 10 && 'max-h-[max(442px,calc(100dvh-458px))]',
      )}
    >
      <table
        data-testid="user-table"
        className="w-full table-fixed border-separate border-spacing-0 text-center text-sm whitespace-nowrap"
        style={{ minWidth }}
      >
        <colgroup>
          {headers.map(({ column }) => (
            <col
              key={column.id}
              style={{ width: column.id === flexible ? undefined : column.getSize() }}
            />
          ))}
        </colgroup>
        <thead data-testid="user-table-header">
          <tr>
            {headers.map((header) => (
              <th
                key={header.id}
                scope="col"
                data-column={header.column.id}
                style={columnPosition(header.column)}
                className={cn(
                  'sticky top-0 z-10 h-10 border-b border-border bg-muted px-1 font-medium',
                  header.column.getIsPinned() && 'z-20',
                )}
              >
                {flexRender(header.column.columnDef.header, header.getContext())}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              data-testid="user-table-row"
              data-row-id={row.id}
              key={row.id}
              aria-selected={row.getIsSelected()}
              className="group"
            >
              {row.getVisibleCells().map((cell) => (
                <td
                  key={cell.id}
                  data-column={cell.column.id}
                  style={columnPosition(cell.column)}
                  className={cn(
                    'h-10 border-b border-border bg-card px-1 group-hover:bg-muted group-aria-selected:bg-secondary',
                    cell.column.getIsPinned() && 'sticky z-1',
                  )}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!records.length && (
        <div
          data-testid="user-empty"
          className="sticky left-0 flex flex-col items-center gap-3 py-16 text-muted-foreground"
        >
          <Inbox className="size-10" />
          {english ? 'No users (0 results)' : '暂无数据（0 条数据）'}
        </div>
      )}
    </div>
  )
}

function UserPagination({
  current,
  size,
  total,
  english,
  navigate,
}: {
  current: number
  size: number
  total: number
  english: boolean
  navigate: (page: number, size: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / size))
  const mobileStart = Math.max(1, Math.min(current - 1, pages - 2))
  const start = Math.max(1, Math.min(current - 4, pages - 8))
  return (
    <nav
      data-testid="user-pagination"
      className="flex flex-wrap items-center justify-end gap-2 text-sm tabular-nums"
      aria-label={english ? 'User pages' : '用户分页'}
    >
      <span data-testid="user-page-total" className="text-muted-foreground max-sm:sr-only">
        {english ? `${total} users` : `共 ${total} 条`}
      </span>
      <Button
        data-testid="user-page-prev"
        variant="outline"
        size="icon-sm"
        disabled={current <= 1}
        aria-label={english ? 'Previous page' : '上一页'}
        className="border-border"
        onClick={() => navigate(current - 1, size)}
      >
        <ChevronLeft />
      </Button>
      {Array.from({ length: Math.min(pages, 9) }, (_, index) => {
        const page = start + index
        return (
          <Button
            key={page}
            size="icon-sm"
            variant={current === page ? 'outline' : 'ghost'}
            aria-current={current === page ? 'page' : undefined}
            className={cn(
              current === page && 'border-primary text-primary dark:border-primary',
              (page < mobileStart || page > mobileStart + 2) && 'max-sm:hidden',
            )}
            onClick={() => navigate(page, size)}
          >
            {page}
          </Button>
        )
      })}
      <Button
        data-testid="user-page-next"
        variant="outline"
        size="icon-sm"
        disabled={current >= pages}
        aria-label={english ? 'Next page' : '下一页'}
        className="border-border"
        onClick={() => navigate(current + 1, size)}
      >
        <ChevronRight />
      </Button>
      <Select value={String(size)} onValueChange={(value) => navigate(1, Number(value))}>
        <SelectTrigger
          data-testid="user-page-size"
          size="sm"
          aria-label={english ? 'Page size' : '每页条数'}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="soybean-ui border-border" position="popper">
          {[10, 15, 20, 25, 30].map((value) => (
            <SelectItem key={value} value={String(value)}>
              {value}
              {english ? ' / page' : ' 条/页'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </nav>
  )
}

type Change =
  | { type: 'save'; id?: UserRow['id']; draft: UserDraft }
  | { type: 'delete'; ids: UserRow['id'][] }
const endpoint = '/api/v1/users'

async function changeUser(change: Change) {
  if (change.type === 'delete') {
    const { data, response } = await fetchClient.DELETE(endpoint, { body: { ids: change.ids } })
    if (!data) throw new Error(String(response.status))
    return data.deletedCount
  }
  const { draft, id } = change
  const result =
    id === undefined
      ? await fetchClient.POST(endpoint, { body: draft })
      : await fetchClient.PUT(endpoint, { body: { ...draft, id } })
  if (!result.data) throw new Error(String(result.response.status))
  return 0
}

function useUsers(identityKey: string) {
  const search = useLocation({ select: (location) => location.searchStr })
  const [query, setQuery] = useState<UserQuery>(() => {
    const current = Number(new URLSearchParams(search).get('current'))
    return { current: Number.isSafeInteger(current) && current > 0 ? current : 1, size: 10 }
  })
  const [revision, refresh] = useReducer((value: number) => value + 1, 0)
  const active = useRef({ identityKey, requestId: 0 })
  const mock500 =
    !import.meta.env.VITE_API_BASE &&
    !revision &&
    new URLSearchParams(search).get('mock500') === '1'
  const list = useQuery({
    queryKey: ['manage-users', identityKey, query, revision, mock500],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const request = { identityKey, requestId: active.current.requestId + 1 }
      active.current = request
      const { data, response } = await fetchClient.GET(endpoint, {
        params: { query: mock500 ? { ...query, mock500: 1 } : query },
        signal,
      })
      if (signal.aborted || !isCurrentUserRequest(request, active.current)) {
        throw new DOMException('Superseded request', 'AbortError')
      }
      if (!data) throw new Error(String(response.status))
      return data
    },
  })
  function load(next: UserQuery = query) {
    setQuery(next)
    refresh()
  }
  return { query, list, load }
}

type Overlay =
  | { type: 'drawer'; row?: UserRow }
  | { type: 'delete'; target: Parameters<typeof resolveUserDeleteIds>[0]; name?: string }

function UserDirectory({
  identityKey,
  english,
  accounts,
}: Pick<ManageProps, 'identityKey' | 'english' | 'accounts'>) {
  const { query, list, load } = useUsers(identityKey)
  const [columns, dispatch] = useReducer(updateUserColumns, initialColumns)
  const layout = useColumnLayout(columns)
  const [selected, setSelected] = useState<RowSelectionState>({})
  const [overlay, setOverlay] = useState<Overlay>()
  const opener = useRef<HTMLElement | null>(null)
  const operationToast = useRef<string | number | undefined>(undefined)
  const open = useCallback((next: Overlay) => {
    if (operationToast.current !== undefined) {
      toast.dismiss(operationToast.current)
      operationToast.current = undefined
    }
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOverlay(next)
  }, [])
  const submitting = useRef(false)
  const mutation = useMutation({ mutationFn: changeUser })
  const checkedRowKeys = Object.keys(selected).filter((id) => selected[id])
  const total = list.data?.total ?? 0
  const roles = accounts.map(({ name, code }) => ({ roleName: name, roleCode: code }))
  const close = () => setOverlay(undefined)
  const restoreFocus = (event: Event) => {
    event.preventDefault()
    opener.current?.focus({ preventScroll: true })
  }
  const change = (command: Change) => {
    if (submitting.current || mutation.isPending) return
    submitting.current = true
    const toastOptions = { position: 'top-center', id: operationToast.current } as const
    mutation.mutate(command, {
      onSettled: () => {
        submitting.current = false
      },
      onError: () => {
        operationToast.current = toast.error(
          english ? 'Unable to save changes. Try again.' : '操作失败，请重试',
          toastOptions,
        )
      },
      onSuccess: (deletedCount) => {
        let current = query.current
        if (command.type === 'delete') {
          current = resolveUserPageAfterDelete(current, query.size, total, deletedCount)
          const removed = new Set(command.ids.map(String))
          setSelected(
            Object.fromEntries(
              checkedRowKeys.filter((key) => !removed.has(key)).map((key) => [key, true]),
            ),
          )
          operationToast.current = toast.success(english ? 'Deleted' : '删除成功', toastOptions)
        } else {
          if (command.id === undefined) current = 1
          setSelected({})
          operationToast.current = toast.success(
            english ? 'Saved' : command.id === undefined ? '新增成功' : '修改成功',
            toastOptions,
          )
        }
        close()
        load({ ...query, current })
      },
    })
  }
  const refreshText = english ? 'Refresh' : '刷新'
  return (
    <section data-testid="manage-user-page" className="flex min-w-0 flex-col gap-4">
      <UserSearch
        english={english}
        onSearch={(filters) => {
          setSelected({})
          load(buildUserQuery({ ...filters, size: query.size, current: 1 }))
        }}
      />
      <Card data-testid="user-list" className="min-w-0 gap-3 border-0 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-base font-medium">{english ? 'User list' : '用户列表'}</h1>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <Button
              data-testid="user-add"
              variant="outline"
              size="sm"
              className={primaryOutline}
              onClick={() => open({ type: 'drawer' })}
            >
              <Plus />
              {english ? 'Add' : '新增'}
            </Button>
            <Button
              data-testid="user-batch-delete"
              variant="outline"
              size="sm"
              className={cn(
                deleteOutline,
                'dark:disabled:border-destructive/50 dark:disabled:opacity-90',
              )}
              disabled={!checkedRowKeys.length || !list.data?.records.length}
              onClick={() => open({ type: 'delete', target: { mode: 'batch', checkedRowKeys } })}
            >
              <Trash2 />
              {english ? 'Delete selected' : '批量删除'}
            </Button>
            <Button
              data-testid="user-refresh"
              variant="outline"
              size="sm"
              aria-label={refreshText}
              className="h-7 border-input"
              onClick={() => {
                setSelected({})
                load()
              }}
            >
              <RefreshCw className={cn(list.isFetching && 'animate-spin')} />
              <span className="hidden sm:inline">{refreshText}</span>
            </Button>
            <ColumnSettings
              columns={columns}
              columnPinning={layout.columnPinning}
              dispatch={dispatch}
              english={english}
            />
          </div>
        </div>
        {list.isError ? (
          <div
            data-testid="user-error"
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-sm"
          >
            <CircleAlert className="size-9 text-destructive" />
            {english ? 'Could not load users' : '用户列表加载失败'} ({list.error.message})
            <Button data-testid="user-retry" onClick={() => load()}>
              {english ? 'Retry' : '重试'}
            </Button>
          </div>
        ) : list.data ? (
          <>
            <UserTable
              records={list.data.records}
              query={list.data}
              layout={layout}
              english={english}
              selected={selected}
              setSelected={setSelected}
              open={open}
            />
            <UserPagination
              current={list.data.current}
              size={list.data.size}
              total={total}
              english={english}
              navigate={(current, size) => load({ ...query, current, size })}
            />
          </>
        ) : (
          <div className="space-y-2 overflow-hidden">
            <output className="sr-only">{english ? 'Loading users' : '正在加载用户'}</output>
            {Array.from({ length: query.size }, (_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </div>
        )}
      </Card>
      {overlay?.type === 'drawer' && (
        <UserDrawer
          key={overlay.row?.id ?? 'create'}
          row={overlay.row}
          roles={roles}
          english={english}
          onClose={close}
          onCloseAutoFocus={restoreFocus}
          saving={mutation.isPending}
          onSave={(draft) => change({ type: 'save', id: overlay.row?.id, draft })}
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
            onCloseAutoFocus={restoreFocus}
            size="sm"
            className="soybean-ui border-border text-foreground"
            data-testid={
              overlay.target.mode === 'batch' ? 'user-batch-delete-dialog' : 'user-delete-dialog'
            }
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{english ? 'Confirm deletion' : '确认删除'}</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere">
                {overlay.target.mode === 'batch'
                  ? english
                    ? `Delete ${overlay.target.checkedRowKeys.length} selected users?`
                    : `确定删除选中的 ${overlay.target.checkedRowKeys.length} 位用户吗？`
                  : english
                    ? `Delete user “${overlay.name}”?`
                    : `确定删除用户“${overlay.name}”吗？`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                data-testid="user-delete-cancel"
                className="border-input"
                disabled={mutation.isPending}
              >
                {english ? 'Cancel' : '取消'}
              </AlertDialogCancel>
              <AlertDialogAction
                data-testid="user-delete-confirm"
                disabled={mutation.isPending}
                className="bg-destructive text-white hover:bg-destructive/90 dark:text-background"
                onClick={(event) => {
                  event.preventDefault()
                  change({ type: 'delete', ids: resolveUserDeleteIds(overlay.target) })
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
