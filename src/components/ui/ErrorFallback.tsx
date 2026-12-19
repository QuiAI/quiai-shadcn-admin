import type { FallbackProps } from 'react-error-boundary'

export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div
      data-testid="error-fallback"
      className="m-6 rounded-md border border-destructive/40 bg-muted p-6"
    >
      <h2 className="text-base font-semibold text-destructive">页面渲染异常</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : '未知错误'}
      </p>
      <button
        type="button"
        data-testid="error-retry-btn"
        onClick={resetErrorBoundary}
        className="mt-4 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground"
      >
        点击重试
      </button>
    </div>
  )
}
