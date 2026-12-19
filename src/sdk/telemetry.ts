import * as Sentry from '@sentry/react'

export function initTelemetry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined
  if (!dsn) return

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.2,
    replaysSessionSampleRate: 0.05,
    replaysOnErrorSampleRate: 1.0,
  })
}

export const telemetry = {
  captureError(error: unknown, context?: Record<string, unknown>) {
    Sentry.captureException(error, context ? { extra: context } : undefined)
  },
  track(event: string, payload?: Record<string, unknown>) {
    Sentry.addBreadcrumb({
      category: 'business',
      message: event,
      data: payload,
      level: 'info',
    })
  },
}
