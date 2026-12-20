export function copyText(
  text: string,
  writeText?: (text: string) => Promise<void>,
): Promise<'empty' | 'unavailable' | 'failed' | 'success'> {
  if (text === '') return Promise.resolve('empty')
  if (typeof writeText !== 'function') return Promise.resolve('unavailable')

  try {
    return writeText(text).then(
      () => 'success' as const,
      () => 'failed' as const,
    )
  } catch {
    return Promise.resolve('failed')
  }
}

export function getCopyFeedback(
  status: 'idle' | 'copying' | 'empty' | 'unavailable' | 'failed' | 'success',
  text: string,
): string {
  switch (status) {
    case 'idle':
      return ''
    case 'copying':
      return '正在复制，请稍候…'
    case 'empty':
      return '请输入要复制的内容'
    case 'unavailable':
      return '当前浏览器不支持剪贴板写入，请手动复制'
    case 'failed':
      return '复制失败，请检查剪贴板权限后重试'
    case 'success':
      return `复制成功「${text}」`
  }
}
