import { useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  CircleUserRound,
  CircleX,
  ExternalLink,
  FoldHorizontal,
  Fullscreen,
  House,
  Languages,
  ListTree,
  LogOut,
  Maximize,
  Menu,
  Minimize,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Sun,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useIsMobile } from '@/hooks/use-mobile'
import { useAuthStore } from '@/sdk'
import {
  applyTabAction,
  childMenuWidth,
  extractTabsByAllRoutes,
  getSiderAndCollapsedWidth,
  getTabActions,
  getTabIdByRoute,
  layoutModes,
  nextSearchIndex,
  openTab,
  resolveBreadcrumbs,
  resolveLayout,
  resolveMenuPath,
  resolveMenuSelection,
  resolveScroll,
  routePath,
  searchMenuRoutes,
  transitionBreakpoint,
  type LayoutMode,
  type LayoutState,
  type LayoutTab,
  type LayoutTabState,
  type MenuItem,
} from './logic'
import '@/styles/layout.css'

interface Preferences extends LayoutState {
  cacheTabs: boolean
  middleClickClose: boolean
  showSearch: boolean
  showLanguage: boolean
  mixSiderFixed: boolean
  headerFixed: boolean
  scrollMode: 'content' | 'wrapper'
}

const usePreferences = create<Preferences>()(
  persist(
    (): Preferences => ({
      mode: 'vertical',
      collapsed: false,
      mobile: false,
      drawerOpen: false,
      backup: null,
      cacheTabs: true,
      middleClickClose: true,
      showSearch: true,
      showLanguage: true,
      mixSiderFixed: false,
      headerFixed: true,
      scrollMode: 'content',
    }),
    {
      name: 'soybean-layout',
      partialize: ({
        mode,
        collapsed,
        backup,
        cacheTabs,
        middleClickClose,
        mixSiderFixed,
        headerFixed,
        scrollMode,
        showSearch,
        showLanguage,
      }) => ({
        ...(backup ?? { mode, collapsed }),
        cacheTabs,
        middleClickClose,
        mixSiderFixed,
        headerFixed,
        scrollMode,
        showSearch,
        showLanguage,
      }),
    },
  ),
)

const icons: Record<string, LucideIcon> = {
  profile: CircleUserRound,
  'user-center': CircleUserRound,
  home: House,
  manage: Settings,
  user: Users,
  role: ShieldCheck,
  menu: ListTree,
  external: ExternalLink,
}
const menuIds: Record<string, string> = {
  home: 'layout-menu-home',
  manage: 'layout-menu-manage',
  user: 'layout-menu-user',
  role: 'layout-menu-role',
  menu: 'layout-menu-menu',
  external: 'layout-menu-external',
}

function Logo({ english, compact = false }: { english: boolean; compact?: boolean }) {
  const name = english ? 'Soybean Admin' : 'Soybean 管理系统'
  return (
    <Link
      to="/home"
      aria-label={name}
      data-testid="layout-logo"
      className="shell-logo"
      onClick={closeDrawer}
    >
      <Sprout className="size-8 shrink-0 text-primary" aria-hidden="true" />
      {!compact && <span data-testid="layout-logo-title">{name}</span>}
    </Link>
  )
}

function closeDrawer() {
  if (usePreferences.getState().drawerOpen) usePreferences.setState({ drawerOpen: false })
}

function CollapseButton({ english }: { english: boolean }) {
  const collapsed = usePreferences((state) => state.collapsed)
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose
  const label = collapsed
    ? english
      ? 'Expand sidebar'
      : '展开侧栏'
    : english
      ? 'Collapse sidebar'
      : '折叠侧栏'
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-expanded={!collapsed}
      data-testid="layout-collapse-toggle"
      onClick={() => usePreferences.setState({ collapsed: !collapsed })}
    >
      <Icon className="size-5" />
    </Button>
  )
}

interface MenuProps {
  items: readonly MenuItem[]
  branch: MenuItem[]
  view: 'tree' | 'icons' | 'bar' | 'rail'
  select: (item: MenuItem) => void
  selectGroup?: (item: MenuItem) => void
  previewGroup?: (item: MenuItem) => void
  selectedGroup?: string
  headerGroup?: string
}

function PopupItems({
  items,
  branch,
  select,
  mirrored,
}: Pick<MenuProps, 'items' | 'branch' | 'select'> & { mirrored?: boolean }) {
  return items.map((item) => {
    const Icon = icons[item.key] ?? ListTree
    const testId = mirrored ? undefined : menuIds[item.key]
    if (item.children?.length) {
      return (
        <DropdownMenuSub key={item.key}>
          <DropdownMenuSubTrigger data-testid={testId} className="h-10 gap-3">
            <Icon />
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="soybean-ui w-48 border-border p-1.5">
            <PopupItems items={item.children} branch={branch} select={select} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )
    }
    return (
      <DropdownMenuItem
        key={item.key}
        data-testid={testId}
        className="h-10 cursor-pointer gap-3 aria-[current=page]:bg-secondary aria-[current=page]:text-primary"
        aria-current={branch.at(-1)?.key === item.key ? 'page' : undefined}
        onSelect={() => select(item)}
      >
        <Icon />
        {item.label}
      </DropdownMenuItem>
    )
  })
}

function Popup({
  item,
  horizontal,
  trigger,
  branch,
  select,
  headerGroup,
}: {
  item: MenuItem
  horizontal: boolean
  trigger: ReactNode
} & Pick<MenuProps, 'branch' | 'select' | 'headerGroup'>) {
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const cancel = () => window.clearTimeout(timer.current)
  const leave = ({ pointerType }: { pointerType: string }) => {
    if (pointerType !== 'mouse') return
    cancel()
    timer.current = window.setTimeout(() => setOpen(false), 160)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        asChild
        onPointerDown={(event) => {
          if (open && event.pointerType === 'mouse') event.preventDefault()
        }}
        onPointerEnter={(event) => {
          cancel()
          if (event.pointerType === 'mouse') setOpen(true)
        }}
        onPointerLeave={leave}
      >
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        data-testid="layout-submenu-popup"
        side={horizontal ? 'bottom' : 'right'}
        align="start"
        sideOffset={8}
        onPointerEnter={cancel}
        onPointerLeave={leave}
        className="soybean-ui w-48 border-border p-1.5"
      >
        <PopupItems
          items={item.children ?? []}
          branch={branch}
          select={select}
          mirrored={headerGroup === item.key}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MenuList({
  items,
  branch,
  view,
  select,
  selectGroup,
  previewGroup,
  selectedGroup,
  headerGroup,
}: MenuProps) {
  const [expanded, setExpanded] = useState(() => new Set(branch.map((item) => item.key)))
  const compact = view === 'icons'
  return (
    <div className="shell-menu" data-view={view}>
      {items.map((item) => {
        const Icon = icons[item.key] ?? ListTree
        const group = !!item.children?.length
        const active =
          group && selectedGroup
            ? selectedGroup === item.key
            : branch.some((node) => node.key === item.key)
        const button = (
          <Button
            variant="ghost"
            key={item.key}
            data-testid={menuIds[item.key]}
            className="shell-item"
            data-active={active}
            aria-label={item.label}
            aria-current={active && !group ? 'page' : undefined}
            {...(group && previewGroup && { 'aria-expanded': selectedGroup === item.key })}
            onMouseEnter={previewGroup ? () => previewGroup(item) : undefined}
            onClick={group ? selectGroup && (() => selectGroup(item)) : () => select(item)}
          >
            <Icon className="size-5" aria-hidden="true" />
            {!compact && <span>{item.label}</span>}
            {group && !compact && !selectGroup && (
              <ChevronDown className="ml-auto size-4 transition-transform" />
            )}
          </Button>
        )
        // A collapsed primary rail still previews children on hover. After a
        // click the header owns them, so do not show a second copy.
        const previewOnRail = compact && !previewGroup && headerGroup !== item.key
        if (group && (!selectGroup || previewOnRail)) {
          if (view !== 'tree') {
            return (
              <Popup
                key={item.key}
                item={item}
                trigger={button}
                horizontal={view === 'bar'}
                headerGroup={headerGroup}
                branch={branch}
                select={select}
              />
            )
          }
          return (
            <Collapsible
              key={item.key}
              open={expanded.has(item.key)}
              onOpenChange={(open) => {
                const next = new Set(expanded)
                if (open) next.add(item.key)
                else next.delete(item.key)
                setExpanded(next)
              }}
            >
              <CollapsibleTrigger asChild>{button}</CollapsibleTrigger>
              <CollapsibleContent className="pt-1 pl-5">
                <MenuList items={item.children ?? []} view="tree" branch={branch} select={select} />
              </CollapsibleContent>
            </Collapsible>
          )
        }
        if (!compact || (group && previewGroup)) return button
        return (
          <Tooltip key={item.key}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent
              className="soybean-ui"
              data-testid="layout-menu-tooltip"
              side="right"
              sideOffset={8}
            >
              {item.label}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}

type NavigationProps = Pick<MenuProps, 'branch' | 'select'> & {
  menus: MenuItem[]
  english: boolean
  config: ReturnType<typeof resolveLayout>
}

function SideNavigation({ menus, branch, config, english, select }: NavigationProps) {
  const { collapsed, mixSiderFixed } = usePreferences()
  const childrenFirst = config.siderLevel === 2
  const items = childrenFirst ? (branch[0]?.children ?? []) : menus
  const [preview, setPreview] = useState<string>()
  const [chosen, setChosen] = useState<string>()
  const rail = useRef<HTMLElement>(null)
  const activeGroup = chosen ?? branch[config.siderLevel - 1]?.key
  const groups = config.paneLevel ? items.filter((item) => item.children?.length) : []
  const fixedGroup = mixSiderFixed ? groups.find((item) => item.key === activeGroup) : undefined
  const pinned = !!fixedGroup
  const pane = fixedGroup ?? groups.find((item) => item.key === preview)
  const showPane = !!pane?.children?.length
  const { reservedWidth } = getSiderAndCollapsedWidth({
    mode: config.mode,
    collapsed,
    mixSiderFixed: pinned,
    hasChildren: childrenFirst ? !!items.length : showPane,
    hasChildLevelMenus: showPane,
  })
  const sideTestId =
    config.mode === 'vertical'
      ? undefined
      : childrenFirst
        ? 'layout-mix-secondary'
        : 'layout-mix-primary'
  const chooseGroup = (item: MenuItem) => {
    if (!config.paneLevel) return select(item)
    setChosen(item.key)
    setPreview(item.key)
  }
  const chooseLeaf = (item: MenuItem) => {
    setChosen(undefined)
    setPreview(undefined)
    select(item)
  }
  const dismiss = () => setPreview(undefined)
  const pinLabel = pinned
    ? english
      ? 'Unpin menu'
      : '取消固定子菜单'
    : english
      ? 'Pin menu'
      : '固定子菜单'
  return (
    <aside
      data-testid="layout-sider"
      className="shell-sider"
      style={{ width: reservedWidth }}
      data-collapsed={collapsed}
      onMouseLeave={dismiss}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && showPane && !pinned) {
          rail.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
          dismiss()
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) dismiss()
      }}
    >
      <div className="flex min-w-0 flex-1 flex-col" data-testid={sideTestId}>
        {!config.showLogo && <Logo english={english} compact={collapsed || config.rail} />}
        <nav
          ref={rail}
          data-testid="layout-menu"
          aria-label={english ? 'Sidebar' : '侧栏导航'}
          className="min-h-0 flex-1 overflow-y-auto p-2"
        >
          <MenuList
            items={items}
            branch={branch}
            select={chooseLeaf}
            view={collapsed ? 'icons' : config.rail ? 'rail' : 'tree'}
            selectGroup={
              config.paneLevel || config.mode === 'top-hybrid-sidebar-first'
                ? chooseGroup
                : undefined
            }
            previewGroup={config.paneLevel ? (item) => setPreview(item.key) : undefined}
            selectedGroup={showPane ? pane.key : undefined}
            headerGroup={config.mode === 'top-hybrid-sidebar-first' ? branch[0]?.key : undefined}
          />
        </nav>
        {config.rail && (
          <div className="flex justify-center py-2">
            <CollapseButton english={english} />
          </div>
        )}
      </div>
      {showPane && (
        <div
          className="shell-pane"
          style={{ width: childMenuWidth }}
          data-testid={childrenFirst ? undefined : 'layout-mix-secondary'}
          data-fixed={pinned}
        >
          <div data-testid={pinned ? undefined : 'layout-submenu-popup'}>
            <div className="shell-pane-title flex items-center justify-between px-3 font-semibold">
              {pane.label}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={pinLabel}
                title={pinLabel}
                data-testid="layout-mix-pin-toggle"
                aria-pressed={pinned}
                onClick={() => {
                  setChosen(pane.key)
                  setPreview(pane.key)
                  usePreferences.setState({ mixSiderFixed: !pinned })
                }}
              >
                {pinned ? <PinOff /> : <Pin />}
              </Button>
            </div>
            <nav className="p-2">
              <MenuList
                items={pane.children ?? []}
                branch={branch}
                view="tree"
                select={chooseLeaf}
              />
            </nav>
          </div>
        </div>
      )}
    </aside>
  )
}

function HeaderMenu({ menus, branch, config, select, english }: NavigationProps) {
  const sideFirst = config.mode === 'top-hybrid-sidebar-first'
  const pure = config.mode === 'horizontal'
  return (
    <nav
      data-testid="layout-horizontal-menu"
      className="min-w-0 flex-1 overflow-x-auto"
      aria-label={english ? 'Top menu' : '顶部导航'}
    >
      {(!sideFirst || branch[0]?.children?.length) && (
        <div
          data-testid={pure ? undefined : sideFirst ? 'layout-mix-secondary' : 'layout-mix-primary'}
        >
          <MenuList
            branch={branch}
            view="bar"
            items={sideFirst ? (branch[0]?.children ?? []) : menus}
            select={select}
            selectGroup={pure || sideFirst ? undefined : select}
          />
        </div>
      )}
    </nav>
  )
}

function MobileDrawer({ menus, branch, select, english }: NavigationProps) {
  const open = usePreferences((state) => state.drawerOpen)
  const title = english ? 'Navigation' : '导航菜单'
  return (
    <Sheet open={open} onOpenChange={(drawerOpen) => usePreferences.setState({ drawerOpen })}>
      <SheetTrigger asChild>
        <Button
          data-testid="layout-mobile-drawer-toggle"
          variant="ghost"
          size="icon"
          aria-label={title}
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        data-testid="layout-mobile-drawer"
        aria-describedby={undefined}
        className="soybean-ui shell-drawer gap-0 overflow-y-auto border-border text-foreground"
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <Logo english={english} />
        <nav data-testid="layout-menu" className="p-2" aria-label={title}>
          <MenuList items={menus} branch={branch} view="tree" select={select} />
        </nav>
      </SheetContent>
    </Sheet>
  )
}

function Crumbs({ menus, pathname }: { menus: MenuItem[]; pathname: string }) {
  const crumbs = resolveBreadcrumbs(menus, pathname)
  const home = menus.find((item) => item.path === '/home')
  if (!crumbs.length) crumbs.push({ label: pathname.slice(1), path: pathname })
  if (home && crumbs[0]?.label !== home.label) crumbs.unshift(home)
  return (
    <Breadcrumb data-testid="layout-breadcrumb" className="min-w-0 overflow-x-auto">
      <BreadcrumbList className="flex-nowrap whitespace-nowrap">
        {crumbs.map(({ label, path }, index) => {
          const key = resolveMenuPath(menus, path).at(-1)?.key
          const Icon = key && icons[key]
          const content = (
            <>
              {Icon && <Icon className="size-4" aria-hidden="true" />}
              {label}
            </>
          )
          return (
            <Fragment key={path}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {index === crumbs.length - 1 ? (
                  <BreadcrumbPage className="inline-flex items-center gap-1.5">
                    {content}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link className="inline-flex items-center gap-1.5" to={path}>
                      {content}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

function LayoutControls({ mode, english }: { mode: LayoutMode; english: boolean }) {
  const { headerFixed, scrollMode } = usePreferences()
  const fixedLabel = english ? 'Fixed header' : '固定页头'
  return (
    <div className="shell-controls flex shrink-0 items-center gap-2">
      <Select
        value={mode}
        onValueChange={(value) => usePreferences.setState({ mode: value as LayoutMode })}
      >
        <SelectTrigger
          size="sm"
          data-testid="layout-mode-select"
          aria-label={english ? 'Layout' : '布局模式'}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="soybean-ui border-border" position="popper">
          {Object.entries(layoutModes).map(([key, labels]) => (
            <SelectItem key={key} value={key}>
              {labels[english ? 1 : 0]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={scrollMode}
        onValueChange={(value) =>
          usePreferences.setState({ scrollMode: value === 'wrapper' ? 'wrapper' : 'content' })
        }
      >
        <SelectTrigger
          size="sm"
          data-testid="layout-scroll-mode-select"
          aria-label={english ? 'Scroll mode' : '滚动模式'}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="soybean-ui border-border" position="popper">
          <SelectItem value="content">{english ? 'Content' : '内容滚动'}</SelectItem>
          <SelectItem value="wrapper">{english ? 'Page' : '整体滚动'}</SelectItem>
        </SelectContent>
      </Select>
      <label className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
        {fixedLabel}
        <Switch
          data-testid="layout-header-fixed-toggle"
          checked={headerFixed}
          onCheckedChange={(checked) => usePreferences.setState({ headerFixed: checked })}
        />
      </label>
    </div>
  )
}

function BrowserFullscreenButton({ english }: { english: boolean }) {
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  const title = full ? (english ? 'Exit fullscreen' : '退出全屏') : english ? 'Fullscreen' : '全屏'
  return (
    <Button
      variant="ghost"
      size="icon"
      data-testid="layout-fullscreen-toggle"
      aria-label={title}
      title={title}
      aria-pressed={full}
      disabled={!document.fullscreenEnabled}
      onClick={() => {
        const request = full
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
        void request.catch(() => setFull(!!document.fullscreenElement))
      }}
    >
      {full ? <Minimize /> : <Maximize />}
    </Button>
  )
}

function MenuSearch({
  menus,
  english,
  mobile,
  select,
}: Pick<NavigationProps, 'menus' | 'english' | 'select'> & { mobile: boolean }) {
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [ready, setReady] = useState(false)
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const active = useRef<HTMLButtonElement>(null)
  const title = english ? 'Search menus' : '全局搜索'
  const pending = !!keyword.trim() && !ready
  const results = ready ? searchMenuRoutes(menus, keyword) : []

  function changeKeyword(value: string) {
    setKeyword(value)
    setReady(false)
    setIndex(0)
  }

  function changeOpen(next: boolean) {
    if (next) changeKeyword('')
    setOpen(next)
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
      if (event.defaultPrevented || event.isComposing) return
      if (
        event.target instanceof Element &&
        event.target.closest('[role="dialog"][data-state="open"], [role="alertdialog"]')
      ) {
        return
      }
      event.preventDefault()
      if (!event.repeat && !open) changeOpen(true)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [open])

  // The two timers are mutually exclusive. Reopening cancels the previous close.
  useLayoutEffect(() => {
    if (!keyword) return
    if (open && !keyword.trim()) return
    const timer = open
      ? window.setTimeout(() => setReady(true), 300)
      : window.setTimeout(() => changeKeyword(''), 200)
    return () => window.clearTimeout(timer)
  }, [open, keyword])

  useLayoutEffect(() => {
    if (open) input.current?.focus()
  }, [open])
  useLayoutEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest' })
  }, [index, ready])

  function choose(position: number) {
    const result = results[position]
    if (!open || !result) return
    const item = resolveMenuPath(menus, result.path).at(-1)
    if (!item) return
    changeOpen(false)
    select(item)
  }

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-testid="layout-search-toggle"
          aria-label={title}
          title={title + ' (Ctrl / ⌘ + K)'}
          aria-keyshortcuts="Control+k Meta+k"
        >
          <Search />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="soybean-ui shell-search"
        data-testid="layout-search-modal"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          input.current?.focus()
        }}
        onEscapeKeyDown={(event) => {
          if (event.isComposing) event.preventDefault()
        }}
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <div className="flex items-center gap-2 p-4">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground" />
            <Input
              ref={input}
              className="h-11 pl-10"
              data-testid="layout-search-input"
              aria-label={title}
              role="combobox"
              aria-autocomplete="list"
              aria-controls="shell-search-list"
              aria-expanded={open}
              aria-activedescendant={results[index] ? 'shell-option-' + index : undefined}
              autoComplete="off"
              placeholder={english ? 'Enter keywords to search' : '请输入关键词搜索'}
              value={keyword}
              onChange={(event) => changeKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return
                const key = event.key
                if (key === 'Enter') {
                  event.preventDefault()
                  choose(index)
                } else if (results.length && (key === 'ArrowUp' || key === 'ArrowDown')) {
                  event.preventDefault()
                  setIndex((current) =>
                    nextSearchIndex(current, results.length, key === 'ArrowUp' ? 'up' : 'down'),
                  )
                }
              }}
            />
          </div>
          {mobile && (
            <Button
              variant="ghost"
              data-testid="layout-search-cancel"
              onClick={() => changeOpen(false)}
            >
              {english ? 'Cancel' : '取消'}
            </Button>
          )}
        </div>
        <div className="min-h-0 overflow-y-auto px-4 max-sm:flex-1">
          <div
            role="listbox"
            id="shell-search-list"
            aria-label={title}
            aria-busy={pending}
            data-testid="layout-search-results"
          >
            {results.map(({ path, label, parentLabels }, position) => {
              const selected = index === position
              return (
                <button
                  type="button"
                  key={path}
                  ref={selected ? active : undefined}
                  id={'shell-option-' + position}
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  data-testid="layout-search-result"
                  data-active={selected}
                  className="mb-2 flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-md bg-muted px-4 py-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-primary aria-selected:text-primary-foreground"
                  onMouseMove={() => setIndex(position)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(position)}
                >
                  {[...parentLabels, label].join(' / ')}
                  {selected && <ArrowRight className="size-4 shrink-0" />}
                </button>
              )
            })}
          </div>
          {pending && (
            <p role="status" className="shell-search-message">
              {english ? 'Searching…' : '搜索中…'}
            </p>
          )}
          {ready && !results.length && (
            <p role="status" data-testid="layout-search-empty" className="shell-search-message">
              {english ? 'No results' : '无数据'}
            </p>
          )}
        </div>
        <div data-testid="layout-search-shortcuts" className="shell-shortcuts">
          <span>
            <kbd>↵</kbd> {english ? 'Confirm' : '确认'}
          </span>
          <span>
            <kbd>↑↓</kbd> {english ? 'Switch' : '切换'}
          </span>
          <span>
            <kbd>ESC</kbd> {english ? 'Close' : '关闭'}
          </span>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function ThemeSettings({ english }: { english: boolean }) {
  const { showSearch, showLanguage, cacheTabs, middleClickClose } = usePreferences()
  const title = english ? 'Theme settings' : '主题配置'
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-testid="layout-theme-settings"
          aria-label={title}
          title={title}
        >
          <SlidersHorizontal />
        </Button>
      </SheetTrigger>
      <SheetContent
        data-testid="layout-theme-drawer"
        aria-describedby={undefined}
        className="soybean-ui gap-0 overflow-auto border-border bg-card p-5 text-foreground"
      >
        <SheetTitle className="mb-4">{title}</SheetTitle>
        <label className="flex items-center justify-between border-t border-border py-4 text-sm">
          {english ? 'Cache tabs' : '标签栏信息缓存'}
          <Switch
            data-testid="layout-tabs-cache-switch"
            checked={cacheTabs}
            onCheckedChange={(checked) => usePreferences.setState({ cacheTabs: checked })}
          />
        </label>
        <label className="flex items-center justify-between border-t border-border py-4 text-sm">
          {english ? 'Middle-click to close tabs' : '中键关闭页签'}
          <Switch
            checked={middleClickClose}
            onCheckedChange={(checked) => usePreferences.setState({ middleClickClose: checked })}
          />
        </label>
        <label className="flex items-center justify-between border-t border-border py-4 text-sm">
          {english ? 'Global search' : '全局搜索'}
          <Switch
            data-testid="layout-search-preference"
            checked={showSearch}
            onCheckedChange={(checked) => usePreferences.setState({ showSearch: checked })}
          />
        </label>
        <label className="flex items-center justify-between border-t border-border py-4 text-sm">
          {english ? 'Language switch' : '语言切换'}
          <Switch
            data-testid="layout-language-preference"
            checked={showLanguage}
            onCheckedChange={(checked) => usePreferences.setState({ showLanguage: checked })}
          />
        </label>
      </SheetContent>
    </Sheet>
  )
}

function UserMenu({
  username,
  english,
  onLogout,
}: {
  username: string
  english: boolean
  onLogout: () => void
}) {
  const name = username === 'super' ? 'Super' : username
  const navigate = useNavigate()
  const logoutSelected = useRef(false)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-testid="layout-user-menu"
          aria-label={english ? name + ' · User menu, Sign out' : name + ' · 用户菜单，退出登录'}
          variant="ghost"
          className="gap-2 px-2"
        >
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-full bg-secondary font-semibold text-primary"
          >
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="max-w-20 truncate">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="soybean-ui w-40 border-border p-1.5"
        onCloseAutoFocus={(event) => {
          if (!logoutSelected.current) return
          logoutSelected.current = false
          event.preventDefault()
          onLogout()
        }}
      >
        <DropdownMenuItem
          data-testid="layout-user-center"
          className="h-10 cursor-pointer"
          onSelect={() => void navigate({ to: '/user-center' })}
        >
          <CircleUserRound />
          {english ? 'User center' : '个人中心'}
        </DropdownMenuItem>
        <DropdownMenuItem
          data-testid="layout-user-logout"
          className="h-10 cursor-pointer"
          onSelect={() => {
            logoutSelected.current = true
          }}
        >
          <LogOut />
          {english ? 'Log out' : '退出登录'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface TabCache {
  cachedUserId: string | null
  cached: LayoutTabState | null
}

const emptyCache: TabCache = { cachedUserId: null, cached: null }
const tabCache = create<TabCache>()(persist(() => emptyCache, { name: 'globalTabs' }))

// Startup can clear an empty SDK store before restoring a tab-scoped session.
const unsubscribeTabs = useAuthStore.subscribe(({ token }, previous) => {
  if (previous.token && !token) tabCache.setState(emptyCache)
})
import.meta.hot?.dispose(unsubscribeTabs)

type TabAction = Parameters<typeof applyTabAction>[2]
type TabRoute = { path: string; title: string; multiTab: boolean; icon: LucideIcon }

function tabRoutes(items: readonly MenuItem[]): TabRoute[] {
  return items.flatMap((item) => {
    if (item.children?.length) return tabRoutes(item.children)
    if (item.meta?.href) return []
    return [
      {
        path: item.path,
        title: item.label,
        multiTab: item.meta?.multiTab ?? item.path === '/function/multi-tab',
        icon: icons[item.key] ?? ListTree,
      },
    ]
  })
}

function useLayoutTabs(pages: MenuItem[], currentUserId: string) {
  const router = useRouter()
  const href = useLocation({ select: (location) => location.href })
  const cacheEnabled = usePreferences((state) => state.cacheTabs)
  const accessibleRoutes = useMemo(
    () => tabRoutes(pages).filter((route) => Object.hasOwn(router.routesByPath, route.path)),
    [pages, router],
  )
  const current = accessibleRoutes.find((route) => route.path === routePath(href))
  const pageKey = getTabIdByRoute(href, !!current?.multiTab)
  const [state, setState] = useState(() =>
    extractTabsByAllRoutes({
      ...tabCache.getState(),
      currentUserId,
      cacheEnabled,
      accessibleRoutes,
    }),
  )
  const previousCache = useRef(cacheEnabled)
  useLayoutEffect(() => {
    const reset = previousCache.current && !cacheEnabled
    previousCache.current = cacheEnabled
    setState((previous) => {
      const valid = extractTabsByAllRoutes({
        cached: previous,
        cachedUserId: currentUserId,
        currentUserId,
        cacheEnabled: !reset,
        accessibleRoutes,
      })
      if (!current) return valid
      // The URL also covers explicit deep links, back/forward and hash history.
      return openTab(valid, {
        id: pageKey,
        href,
        title: current.title,
        pinned: false,
      })
    })
    if (!current && useAuthStore.getState().token) {
      void router.navigate({ to: '/home', replace: true })
    }
  }, [accessibleRoutes, currentUserId, current, href, pageKey, cacheEnabled, router])

  useLayoutEffect(() => {
    if (!cacheEnabled) {
      tabCache.setState(emptyCache)
      return
    }
    function save() {
      if (useAuthStore.getState().token) {
        tabCache.setState({ cachedUserId: currentUserId, cached: state })
      }
    }
    save()
    window.addEventListener('beforeunload', save)
    return () => window.removeEventListener('beforeunload', save)
  }, [cacheEnabled, currentUserId, state])

  async function act(targetId: string, action: TabAction) {
    const { state: next, removedTabIds, activeHref } = applyTabAction(state, targetId, action)
    setState(next)
    if (!removedTabIds.length) return
    if (removedTabIds.includes(state.activeId)) {
      await router.navigate({ href: activeHref, replace: true })
    }
    // A departing match becomes cached only after the replacement navigation.
    router.clearCache({
      filter: (match) => {
        const route = accessibleRoutes.find((item) => item.path === match.pathname)
        if (!route || match.fullPath !== route.path) return false
        const url = match.pathname + router.options.stringifySearch(match.search)
        return removedTabIds.includes(getTabIdByRoute(url, route.multiTab))
      },
    })
  }

  return { state, act, accessibleRoutes, pageKey }
}

const tabCommands = {
  close: ['关闭', 'Close', X, 'layout-tab-menu-close'],
  closeOthers: ['关闭其它', 'Close others', FoldHorizontal, 'layout-tab-menu-close-others'],
  closeLeft: ['关闭左侧', 'Close to the left', ArrowLeft, 'layout-tab-menu-close-left'],
  closeRight: ['关闭右侧', 'Close to the right', ArrowRight, 'layout-tab-menu-close-right'],
  closeAll: ['关闭所有', 'Close all', CircleX, 'layout-tab-menu-close-all'],
  pin: ['固定', 'Pin', Pin, 'layout-tab-menu-pin'],
  unpin: ['取消固定', 'Unpin', PinOff, 'layout-tab-menu-pin'],
} as const

function TabStrip({
  state,
  act,
  accessibleRoutes,
  english,
}: ReturnType<typeof useLayoutTabs> & { english: boolean }) {
  const strip = useRef<HTMLElement>(null)
  const middleClickClose = usePreferences((prefs) => prefs.middleClickClose)
  const [targetId, setTargetId] = useState<string | null>(null)
  useLayoutEffect(() => {
    const element = strip.current
    if (!element) return
    const reveal = () => {
      const active = element.querySelector('[data-active="true"]')?.getBoundingClientRect()
      if (!active) return
      const bounds = element.getBoundingClientRect()
      if (active.left < bounds.left) element.scrollLeft += active.left - bounds.left
      else if (active.right > bounds.right) element.scrollLeft += active.right - bounds.right
    }
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || !event.deltaY || element.scrollWidth <= element.clientWidth) return
      event.preventDefault()
      element.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1)
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(element)
    element.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      element.removeEventListener('wheel', wheel)
    }
  }, [state])

  function renderTab(tab: LayoutTab) {
    const active = state.activeId === tab.id
    const path = routePath(tab.href)
    const route = accessibleRoutes.find((item) => item.path === path)
    const Icon = route?.icon ?? ListTree
    const middle = middleClickClose && !tab.pinned
    return (
      <ContextMenu key={tab.id} onOpenChange={(open) => setTargetId(open ? tab.id : null)}>
        <ContextMenuTrigger asChild>
          <div
            className="shell-tab relative px-0! data-[active=true]:border-b-2 data-[active=true]:border-primary"
            data-testid="layout-tab"
            data-tab-id={tab.id}
            data-active={active}
            data-pinned={tab.pinned}
            onMouseDown={(event) => {
              if (middle && event.button === 1) event.preventDefault()
            }}
            onAuxClick={(event) => {
              if (!middle || event.button !== 1) return
              event.preventDefault()
              void act(tab.id, 'close')
            }}
          >
            <Link
              to={path}
              href={tab.href}
              activeOptions={{ exact: true }}
              aria-current={active ? 'page' : undefined}
              title={route?.multiTab ? tab.title + ' · ' + tab.id : tab.title}
              className="flex h-full items-center gap-2 rounded-t-lg pl-4 whitespace-nowrap outline-offset-[-2px] last:pr-4 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Icon className="size-4" />
              {tab.title}
              {tab.pinned && tab.id !== '/home' && <Pin className="size-3.5" />}
            </Link>
            {!tab.pinned && (
              <Button
                data-testid="layout-tab-close"
                variant="ghost"
                size="icon-xs"
                className="mr-2 rounded-full hover:bg-foreground/10"
                aria-label={(english ? 'Close ' : '关闭') + tab.title}
                onClick={() => void act(tab.id, 'close')}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        </ContextMenuTrigger>
        {targetId === tab.id && (
          <ContextMenuContent
            data-testid="layout-tab-context-menu"
            className="soybean-ui w-44 border-border p-1.5"
          >
            {getTabActions(state.tabs, targetId).map(({ action, disabled }) => {
              const [zh, en, CommandIcon, testId] = tabCommands[action]
              return (
                <Fragment key={action}>
                  {(action === 'pin' || action === 'unpin') && <ContextMenuSeparator />}
                  <ContextMenuItem
                    data-testid={testId}
                    className="h-9 cursor-pointer gap-3"
                    disabled={disabled}
                    onSelect={() => void act(targetId, action)}
                  >
                    <CommandIcon />
                    {english ? en : zh}
                  </ContextMenuItem>
                </Fragment>
              )
            })}
          </ContextMenuContent>
        )}
      </ContextMenu>
    )
  }

  return (
    <nav
      ref={strip}
      data-testid="layout-tabs-scroll"
      aria-label={english ? 'Open pages' : '已打开页面'}
      className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
    >
      {state.tabs.map(renderTab)}
    </nav>
  )
}

interface LayoutProps {
  children: ReactNode
  logout: ReactNode
  username: string
  accountPages: MenuItem[]
  tabs: string[]
  menus: MenuItem[]
  english: boolean
  dark: boolean
  toggleTheme: () => void
  toggleLanguage: () => void
}

export function AppLayout(props: LayoutProps) {
  // The shared hook reports false until its first media query has run.
  const mobile = useIsMobile()
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  useLayoutEffect(() => {
    if (ready) usePreferences.setState((state) => transitionBreakpoint(state, mobile))
  }, [ready, mobile])
  return ready ? <Shell key={props.username} {...props} /> : null
}

function Shell({
  children,
  menus,
  accountPages,
  username,
  english,
  dark,
  logout,
  toggleTheme,
  toggleLanguage,
}: LayoutProps) {
  const { headerFixed, scrollMode, mode, collapsed, mobile, showSearch, showLanguage } =
    usePreferences()
  const [contentFull, setContentFull] = useState(false)
  const [revision, setRevision] = useState(0)
  const queryClient = useQueryClient()
  const account = useRef<HTMLDivElement>(null)

  const pathname = useLocation({ select: (location) => routePath(location.pathname) })
  const navigate = useNavigate()
  const [selectedParent, setSelectedParent] = useState<string>()
  useLayoutEffect(() => setSelectedParent(undefined), [pathname, mode, mobile])
  const shell = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    closeDrawer()
    shell.current?.scrollTo(0, 0)
  }, [pathname])
  const parent = menus.find((item) => item.key === selectedParent)
  const branch = parent ? [parent] : resolveMenuPath(menus, pathname)
  const config = resolveLayout(mode, !!branch[0]?.children?.length, mobile)
  const scroll = resolveScroll(config.direction, scrollMode, headerFixed)
  const select = (item: MenuItem) => {
    const { parent, to } = resolveMenuSelection(config.mode, item)
    setSelectedParent(parent)
    if (!to) return
    closeDrawer()
    if (item.meta?.href) window.open(item.meta.href, '_blank', 'noopener,noreferrer')
    else void navigate({ to })
  }
  const navigation = { menus, branch, config, select, english }
  const pages = useMemo(() => [...menus, ...accountPages], [menus, accountPages])
  const tabs = useLayoutTabs(pages, username)
  const refreshLabel = english ? 'Refresh page' : '刷新页面'
  const themeLabel = english ? 'Toggle theme' : '切换明暗主题'
  const contentLabel = contentFull
    ? english
      ? 'Exit content fullscreen'
      : '退出内容全屏'
    : english
      ? 'Content fullscreen'
      : '内容全屏'

  return (
    <TooltipProvider delayDuration={100}>
      <div
        data-testid="app-layout"
        ref={shell}
        className="soybean-ui app-shell"
        data-mode={config.mode}
        data-direction={config.direction}
        data-mobile={mobile}
        data-content-full={contentFull}
        data-collapsed={collapsed}
        data-header-fixed={scroll.headerFixed}
        data-scroll-mode={scroll.scrollMode}
      >
        {config.siderVisible && <SideNavigation key={config.mode + pathname} {...navigation} />}
        <header data-testid="layout-header" className="shell-header">
          {config.drawer && <MobileDrawer {...navigation} />}
          {config.showLogo && <Logo english={english} />}
          {config.showMenuToggler && <CollapseButton english={english} />}
          {config.showMenu && <HeaderMenu {...navigation} />}
          {!mobile && !config.showMenu && <Crumbs menus={pages} pathname={pathname} />}
          <div
            className="shell-actions ml-auto flex shrink-0 items-center"
            data-testid="layout-header-actions"
          >
            {showSearch && (
              <MenuSearch menus={menus} select={select} english={english} mobile={mobile} />
            )}
            {!mobile && (
              <span className="inline-flex" data-testid="layout-browser-fullscreen-toggle">
                <BrowserFullscreenButton english={english} />
              </span>
            )}
            {showLanguage && (
              <Button
                variant="ghost"
                size="icon"
                data-testid="layout-language-toggle"
                onClick={toggleLanguage}
                title={english ? '中文' : 'English'}
                aria-label={english ? '中文' : 'English'}
              >
                <Languages />
              </Button>
            )}
            <Button
              data-testid="layout-theme-toggle"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={themeLabel}
              aria-label={themeLabel}
              aria-pressed={dark}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <ThemeSettings english={english} />
            <UserMenu
              username={username}
              english={english}
              onLogout={() => {
                const button = account.current?.querySelector<HTMLButtonElement>(
                  '[data-testid="logout-button"]',
                )
                if (!button || button.disabled) {
                  window.alert(
                    english ? 'Log out is unavailable.' : '暂时无法退出登录，请稍后重试。',
                  )
                  return
                }
                button.click()
              }}
            />
          </div>
        </header>
        <div ref={account} hidden>
          {logout}
        </div>
        <div data-testid="layout-tabs" className="shell-tabs">
          <TabStrip {...tabs} english={english} />
          {!mobile && <LayoutControls mode={config.mode} english={english} />}
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              data-testid="layout-tabs-refresh"
              aria-label={refreshLabel}
              title={refreshLabel}
              onClick={() => {
                setRevision((value) => value + 1)
                void queryClient.refetchQueries({ type: 'active' })
              }}
            >
              <RefreshCw />
            </Button>
            <span className="inline-flex" data-testid="layout-content-fullscreen-toggle">
              <Button
                variant="ghost"
                size="icon-sm"
                data-testid="layout-tabs-content-fullscreen"
                aria-label={contentLabel}
                aria-pressed={contentFull}
                title={contentLabel}
                onClick={() => setContentFull((full) => !full)}
              >
                {contentFull ? <Minimize /> : <Fullscreen />}
              </Button>
            </span>
          </div>
        </div>
        <div className="shell-body" key={tabs.pageKey + ':' + revision}>
          <main data-testid="layout-content" className="shell-content min-w-0 flex-1 p-4">
            {children}
          </main>
          <footer
            data-testid="layout-footer"
            className="flex min-h-12 shrink-0 flex-wrap items-center justify-center gap-x-6 bg-card px-3 py-1 text-sm text-muted-foreground"
          >
            <span>Copyright MIT © 2021 Soybean</span>
          </footer>
        </div>
      </div>
    </TooltipProvider>
  )
}
