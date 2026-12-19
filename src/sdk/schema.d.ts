/**
 * 由 openapi-typescript 自动生成的 OpenAPI paths 契约占位。
 * 真实项目运行: pnpm exec openapi-typescript <openapi.json> -o src/sdk/schema.d.ts
 */
export interface paths {
  '/api/v1/orders': {
    get: {
      parameters: {
        query?: {
          page?: number
          status?: 'all' | 'pending' | 'paid' | 'cancelled'
        }
      }
      responses: {
        200: {
          content: {
            'application/json': {
              items: Array<{
                id: string
                customer: string
                amount: number
                status: 'pending' | 'paid' | 'cancelled'
                createdAt: string
              }>
              total: number
            }
          }
        }
      }
    }
  }
}
