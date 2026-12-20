import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { cn } from '@/sdk'
import type { normalizeDependencies } from './logic'

type Dependencies = ReturnType<typeof normalizeDependencies>

declare const __ABOUT__: {
  version?: string
  builtAt?: string
  github?: string
  preview?: string
  dependencies?: Dependencies
  devDependencies?: Dependencies
}

const project = typeof __ABOUT__ === 'undefined' ? {} : __ABOUT__

interface AboutCardProps {
  id: string
  title: string
  children: ReactNode
  dependency?: boolean
}

function AboutCard({ id, title, children, dependency = false }: AboutCardProps) {
  return (
    <Card
      data-testid={id}
      className={cn('min-w-0 gap-0 border-0 py-0', dependency && 'overflow-clip')}
    >
      <CardHeader
        className={cn(
          'sticky top-0 z-1 block border-b border-border bg-card px-4 pt-3 [.border-b]:pb-3 [[data-scroll-mode=wrapper][data-header-fixed=true]_&]:top-[calc(var(--shell-header)+var(--shell-tabs))]',
          dependency
            ? 'rounded-none shadow-sm [[data-scroll-mode=content]_&]:-top-4'
            : 'rounded-t-[inherit]',
        )}
      >
        <h2 className="text-base leading-6 font-medium">{title}</h2>
      </CardHeader>
      <CardContent className="@container px-4 py-3">{children}</CardContent>
    </Card>
  )
}

const descriptionGrid =
  'grid grid-cols-1 rounded-sm border-t border-l border-border text-sm wrap-anywhere @3xl:grid-cols-2'

interface FieldProps {
  label: string
  children: ReactNode
  dependency?: boolean
}

function Field({ label, children, dependency = false }: FieldProps) {
  const width = dependency ? 'w-3/5' : 'w-28 @3xl:w-32'
  return (
    <div className="flex min-w-0 border-r border-b border-border">
      <dt className={`flex shrink-0 items-center border-r border-border bg-muted/70 p-3 ${width}`}>
        {label}
      </dt>
      <dd className="my-auto min-w-0 flex-1 px-3 py-2">{children}</dd>
    </div>
  )
}

function ProjectLink({ id, href }: { id: string; href?: string }) {
  if (!href) return <span data-testid={id}>—</span>
  return (
    <a
      data-testid={id}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {href}
    </a>
  )
}

interface DependencyCardProps {
  cardId: string
  tableId: string
  title: string
  rows?: Dependencies
}

function cutDependencyRow(table: HTMLDListElement, edge: number) {
  const bounds = table.getBoundingClientRect()
  if (edge <= bounds.top || edge >= bounds.bottom) return
  for (const row of table.children) {
    const { top, bottom } = row.getBoundingClientRect()
    if (bottom <= edge) continue
    // Both cells have at least 8px of padding. Leave small movements in that space alone.
    const above = edge - top
    const below = bottom - edge
    if (above > 8 && below > 8) return { above, below, last: bottom >= bounds.bottom - 1 }
    return
  }
}

function alignDependencyRows(table: HTMLDListElement | null) {
  const content = table?.closest('main')
  const shell = content?.closest('[data-scroll-mode]')
  const header = table?.closest('[data-slot="card"]')?.querySelector('[data-slot="card-header"]')
  if (!table || !content || !shell || !header) return

  // Only correct a row cut through its text after scrolling has stopped.
  let lastAlignment: number | undefined
  let endSpace = 0
  const settle = (event: Event) => {
    const scroller = event.currentTarget
    if (!(scroller instanceof HTMLElement)) return
    const { scrollTop, clientHeight, scrollHeight } = scroller
    if (scrollTop <= 0) return
    const edge = header.getBoundingClientRect().bottom
    const remaining = scrollHeight - clientHeight - scrollTop
    if (remaining <= 1) {
      // Measure the natural end without any space added for a previous viewport.
      const cut = cutDependencyRow(table, edge + remaining - endSpace)
      const needed = cut && !cut.last ? Math.round(cut.below) : 0
      if (needed !== endSpace) {
        endSpace = needed
        table.style.marginBottom = endSpace ? `${endSpace}px` : ''
        scroller.scrollTop = scroller.scrollHeight - clientHeight
      }
      lastAlignment = scroller.scrollTop
      return
    }
    const cut = cutDependencyRow(table, edge)
    if (!cut) return
    const { above, below } = cut
    let delta = above < below ? -above : below
    // Repeated short gestures must be able to advance past a tall, wrapped row.
    if (lastAlignment !== undefined && Math.abs(scrollTop + delta - lastAlignment) < 1) {
      delta = delta < 0 ? below : -above
    }
    lastAlignment = scrollTop + delta
    scroller.scrollTop = lastAlignment
  }
  content.addEventListener('scrollend', settle)
  shell.addEventListener('scrollend', settle)
  return () => {
    content.removeEventListener('scrollend', settle)
    shell.removeEventListener('scrollend', settle)
    table.style.marginBottom = ''
  }
}

function DependencyCard({ cardId, tableId, title, rows }: DependencyCardProps) {
  return (
    <AboutCard id={cardId} title={title} dependency>
      <dl
        ref={alignDependencyRows}
        data-testid={tableId}
        aria-label={title}
        className={descriptionGrid}
      >
        {rows?.length ? (
          rows.map(({ name, version }) => (
            <Field key={name} label={name} dependency>
              {version}
            </Field>
          ))
        ) : (
          <Field label={title} dependency>
            —
          </Field>
        )}
      </dl>
    </AboutCard>
  )
}

const tag =
  'max-w-full rounded-sm border-primary/30 bg-primary/10 text-[13px] leading-5 font-normal whitespace-normal text-primary'

export function AboutPage({ english }: { english: boolean }) {
  const { version, builtAt, github, preview, dependencies, devDependencies } = project
  return (
    <section data-testid="about-page" className="grid min-w-0 grid-cols-1 gap-4">
      <AboutCard id="about-intro-card" title={english ? 'About' : '关于'}>
        <p className="text-sm leading-6">
          {english
            ? 'QuiAI Shadcn Admin is a React and TypeScript admin dashboard built with Vite and shadcn/ui. Use the demo accounts to explore role-based menus, switch layouts and themes, and browse sample data.'
            : 'QuiAI Shadcn Admin 是一个基于 React、TypeScript、Vite 和 shadcn/ui 的后台管理模板。你可以使用演示账号体验不同角色的菜单权限，切换导航布局和明暗主题，或通过模拟数据查看首页概览与系统管理功能。'}
        </p>
      </AboutCard>
      <AboutCard id="about-project-info-card" title={english ? 'Project information' : '项目信息'}>
        <dl data-testid="about-project-info" className={descriptionGrid}>
          <Field label={english ? 'Version' : '版本'}>
            <Badge data-testid="about-version" title="package.json" className={tag}>
              {version || '—'}
            </Badge>
          </Field>
          <Field label={english ? 'Latest build' : '最新构建时间'}>
            <Badge data-testid="about-build-time" className={tag}>
              {builtAt ? (
                <time dateTime={builtAt}>{builtAt.slice(0, 19).replace('T', ' ')} UTC</time>
              ) : (
                '—'
              )}
            </Badge>
          </Field>
          <Field label={english ? 'GitHub' : 'Github 地址'}>
            <ProjectLink id="about-github-link" href={github} />
          </Field>
          <Field label={english ? 'Preview' : '预览地址'}>
            <ProjectLink id="about-preview-link" href={preview} />
          </Field>
        </dl>
      </AboutCard>
      <DependencyCard
        cardId="about-dependencies-card"
        tableId="about-dependencies-table"
        title={english ? 'Production dependencies' : '生产依赖'}
        rows={dependencies}
      />
      <DependencyCard
        cardId="about-dev-dependencies-card"
        tableId="about-dev-dependencies-table"
        title={english ? 'Development dependencies' : '开发依赖'}
        rows={devDependencies}
      />
    </section>
  )
}
