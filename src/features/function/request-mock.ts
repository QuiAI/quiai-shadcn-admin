import { fetchClient } from '@/sdk'
import type { resolveRequestError } from './logic'

type Failure = Parameters<typeof resolveRequestError>[0] & { message: string }
export type Scenario = Failure['scenario']
type Json<T> = { content: { 'application/json': T } }

declare module '@/sdk/schema' {
  interface paths {
    '/api/v1/function/request': {
      get: {
        parameters: { query: { scenario: Scenario; messageCode?: 2222 | 3333 } }
        responses: { 200: Json<Failure | { code: 0 }>; 401: Json<Failure> }
      }
    }
    '/api/v1/function/refresh': {
      post: { responses: { 200: Json<{ token: string }>; 401: Json<{ message: string }> } }
    }
  }
}

function failure(scenario: Scenario, messageCode: 2222 | 3333): Failure {
  switch (scenario) {
    case 'direct-logout':
      return { scenario, code: 8888, message: '登录已失效' }
    case 'modal-logout':
      return { scenario, code: 7777, message: '登录已失效，确认或关闭此窗口后将返回登录页。' }
    case 'token-expired':
      return { scenario, code: 9999, message: '请求的 token 已过期' }
    case 'duplicate-modal':
      return { scenario, code: 7777, message: '重复请求错误(Modal)' }
    case 'duplicate-message':
      return {
        scenario,
        code: messageCode,
        message: messageCode === 2222 ? '重复请求错误(Message)' : '请求超时，请稍后重试',
      }
  }
}

// Use the same onRequest boundary as the MSW adapter, scoped to these two calls.
// A simulated 401 must reach the scenario handler before any SDK session reset.
export function createRequestMock(refreshFails: boolean) {
  let issuedToken = ''
  let revision = 0

  async function request(scenario: Scenario, messageCode: 2222 | 3333 = 2222, token?: string) {
    const { data, error } = await fetchClient.GET('/api/v1/function/request', {
      params: { query: { scenario, messageCode } },
      headers: { 'X-Demo-Token': token ?? 'expired' },
      middleware: [
        {
          onRequest({ request }) {
            if (
              scenario === 'token-expired' &&
              request.headers.get('X-Demo-Token') === issuedToken
            ) {
              return Response.json({ code: 0 })
            }
            const status = scenario === 'direct-logout' || scenario === 'token-expired' ? 401 : 200
            return Response.json(failure(scenario, messageCode), { status })
          },
        },
      ],
    })
    const result = data ?? error
    if (!result) throw new Error('请求未返回结果')
    return result
  }

  async function refresh() {
    const { data } = await fetchClient.POST('/api/v1/function/refresh', {
      middleware: [
        {
          async onRequest() {
            await new Promise((resolve) => setTimeout(resolve, 200))
            if (refreshFails) return Response.json({ message: '续期失败' }, { status: 401 })
            issuedToken = `demo-request-${++revision}`
            return Response.json({ token: issuedToken })
          },
        },
      ],
    })
    if (!data) throw new Error('续期失败')
    return data.token
  }

  return { request, refresh }
}
