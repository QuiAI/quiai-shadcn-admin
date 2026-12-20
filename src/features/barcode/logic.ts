export function validateBarcode(
  format: 'CODE128' | 'CODE39' | 'EAN13' | 'UPCA',
  text: string,
): { valid: true; text: string } | { valid: false; message: string } {
  if (!text.trim()) return { valid: false, message: '请输入条码内容' }

  if (format === 'CODE128') {
    return /^[ -~]+$/.test(text)
      ? { valid: true, text }
      : { valid: false, message: 'CODE128 仅支持可打印的 ASCII 字符' }
  }
  if (format === 'CODE39') {
    return /^[A-Za-z0-9 .$+%/-]+$/.test(text)
      ? { valid: true, text: text.toUpperCase() }
      : { valid: false, message: 'CODE39 仅支持英文字母、数字、空格和 - . $ / + %' }
  }

  const length = format === 'EAN13' ? 13 : 12
  const name = format === 'EAN13' ? 'EAN-13' : 'UPC-A'
  if (text.length !== length || !/^\d+$/.test(text)) {
    return { valid: false, message: `${name} 需要 ${length} 位数字（含校验位）` }
  }

  // Both formats weight the last data digit by 3, then alternate 1 and 3 to the left.
  let sum = 0
  for (let i = length - 2; i >= 0; i--) {
    sum += Number(text[i]) * ((length - i) % 2 === 0 ? 3 : 1)
  }
  const expected = (10 - (sum % 10)) % 10
  if (Number(text.at(-1)) !== expected) {
    return { valid: false, message: `${name} 校验位不正确，末位应为 ${expected}` }
  }
  return { valid: true, text }
}

export function getBarcodeExamples(): Array<{
  id: string
  title: string
  format: 'CODE128' | 'CODE39' | 'EAN13' | 'UPCA'
  text: string
  width: number
  height: number
  background: string
  lineColor: string
  textPosition: 'top' | 'bottom'
  textMargin: number
  fontSize: number
  bold: boolean
}> {
  const defaults = {
    format: 'CODE128',
    text: 'Soybean',
    width: 2,
    height: 100,
    background: '#ffffff',
    lineColor: '#000000',
    textPosition: 'bottom',
    textMargin: 6,
    fontSize: 20,
    bold: false,
  } as const

  return [
    { ...defaults, id: 'code39', title: 'CODE39', format: 'CODE39', text: 'HELLO' },
    { ...defaults, id: 'code128', title: 'CODE128（默认）' },
    { ...defaults, id: 'ean13', title: 'EAN-13', format: 'EAN13', text: '1234567890128' },
    { ...defaults, id: 'upca', title: 'UPC-A', format: 'UPCA', text: '123456789012' },
    {
      ...defaults,
      id: 'short-gray',
      title: '矮灰条',
      text: 'Hello',
      height: 30,
      lineColor: '#707070',
    },
    {
      ...defaults,
      id: 'gray-background',
      title: '灰底白线',
      background: '#666666',
      lineColor: '#ffffff',
    },
    { ...defaults, id: 'large-text', title: '大字号', fontSize: 40 },
    { ...defaults, id: 'wide-bars', title: '粗犷', text: 'Hi', width: 4, textMargin: 30 },
    { ...defaults, id: 'top-bold', title: '顶部粗体', textPosition: 'top', bold: true },
  ]
}

export type BarcodeExample = ReturnType<typeof getBarcodeExamples>[number]
