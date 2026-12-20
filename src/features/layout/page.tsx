import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import {
  ChevronDown,
  ExternalLink,
  House,
  Languages,
  ListTree,
  Maximize,
  Menu,
  Minimize,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Settings,
  ShieldCheck,
  Sprout,
  Sun,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import {
  childMenuWidth,
  getSiderAndCollapsedWidth,
  layoutModes,
  resolveBreadcrumbs,
  resolveLayout,
  resolveMenuPath,
  resolveMenuSelection,
  resolveScroll,
  routePath,
  transitionBreakpoint,
  type LayoutMode,
  type LayoutState,
  type MenuItem,
} from './logic'
import '@/styles/layout.css'

interface Preferences extends LayoutState {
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
      mixSiderFixed: false,
      headerFixed: true,
      scrollMode: 'content',
    }),
    {
      name: 'soybean-layout',
      partialize: ({ mode, collapsed, backup, mixSiderFixed, headerFixed, scrollMode }) => ({
        ...(backup ?? { mode, collapsed }),
        mixSiderFixed,
        headerFixed,
        scrollMode,
      }),
    },
  ),
)

const icons: Record<string, LucideIcon> = {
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

function FullscreenButton({ english }: { english: boolean }) {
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

interface LayoutProps {
  children: ReactNode
  logout: ReactNode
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
  return ready ? <Shell {...props} /> : null
}

function Shell({
  children,
  menus,
  tabs,
  english,
  dark,
  logout,
  toggleTheme,
  toggleLanguage,
}: LayoutProps) {
  const { headerFixed, scrollMode, mode, collapsed, mobile } = usePreferences()

  const pathname = useLocation({ select: (location) => routePath(location.pathname) })
  const navigate = useNavigate()
  const [selectedParent, setSelectedParent] = useState<string>()
  useLayoutEffect(() => setSelectedParent(undefined), [pathname, mode, mobile])
  const shell = useRef<HTMLDivElement>(null)
  const tabBar = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    closeDrawer()
    shell.current?.scrollTo(0, 0)
  }, [pathname])
  useLayoutEffect(() => {
    tabBar.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [pathname, mobile, mode, collapsed, english, tabs])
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
  const openTabs = [...new Set(['/home', ...tabs, pathname])]
    .map((path) =>
      path === '/profile'
        ? { key: 'profile', path, label: english ? 'Profile' : '个人资料' }
        : resolveMenuPath(menus, path).at(-1),
    )
    .filter((item): item is MenuItem => !!item && !item.children && !item.meta?.href)
  const themeLabel = english ? 'Toggle theme' : '切换明暗主题'

  return (
    <TooltipProvider delayDuration={100}>
      <div
        data-testid="app-layout"
        ref={shell}
        className="soybean-ui app-shell"
        data-mode={config.mode}
        data-direction={config.direction}
        data-mobile={mobile}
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
          {!mobile && !config.showMenu && <Crumbs menus={menus} pathname={pathname} />}
          <div className="ml-auto flex shrink-0 items-center">
            {!mobile && <FullscreenButton english={english} />}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleLanguage}
              aria-label={english ? '中文' : 'English'}
            >
              <Languages />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={themeLabel}
              aria-label={themeLabel}
              aria-pressed={dark}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            {logout}
          </div>
        </header>
        <div data-testid="layout-tabs" className="shell-tabs">
          <nav
            ref={tabBar}
            aria-label={english ? 'Open pages' : '已打开页面'}
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
          >
            {openTabs.map((item) => {
              const Icon = icons[item.key] ?? House
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="shell-tab"
                  data-active={item.path === pathname}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              )
            })}
            {!branch.length && (
              <span className="shell-tab" data-active="true">
                {pathname.slice(1)}
              </span>
            )}
          </nav>
          {!mobile && <LayoutControls mode={config.mode} english={english} />}
        </div>
        <div className="shell-body" key={pathname}>
          <main data-testid="layout-content" className="shell-content min-w-0 flex-1 p-4">
            {children}
          </main>
          <footer
            data-testid="layout-footer"
            className="grid h-12 shrink-0 place-items-center bg-card text-sm text-muted-foreground"
          >
            Copyright MIT © 2021 Soybean
          </footer>
        </div>
      </div>
    </TooltipProvider>
  )
}
