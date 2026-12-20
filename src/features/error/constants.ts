export const rootPath = '/'

export const serviceError = {
  code: '500',
  type: 'service-error',
  path: '/500',
  examplePath: '/exception/500',
} as const

export const errorMessages = {
  zh: {
    title: '服务器错误',
    description: '服务异常，请稍后再试。',
    backHome: '返回首页',
  },
  en: {
    title: 'Internal server error',
    description: 'The service is temporarily unavailable. Please try again later.',
    backHome: 'Back to home',
  },
} as const
