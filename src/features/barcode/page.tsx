import { code128, code39, ean13, upca } from '@bwip-js/browser'
import { SlidersHorizontal } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { getBarcodeExamples, validateBarcode, type BarcodeExample } from './logic'

const encoders = { CODE128: code128, CODE39: code39, EAN13: ean13, UPCA: upca }
const formats = { CODE128: 'CODE128', CODE39: 'CODE39', EAN13: 'EAN-13', UPCA: 'UPC-A' }

function BarcodeError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      data-testid="barcode-error"
      className="px-3 text-center text-sm text-destructive"
    >
      {message}
    </p>
  )
}

function BarcodePreview({ example }: { example: BarcodeExample }) {
  const {
    format,
    text,
    width,
    height,
    background,
    lineColor,
    textPosition,
    textMargin,
    fontSize,
    bold,
  } = example
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useLayoutEffect(() => {
    const target = canvas.current
    if (!target) return
    try {
      encoders[format](target, {
        bcid: format.toLowerCase(),
        text,
        scaleX: width,
        scaleY: 1,
        // bwip-js uses millimetres at 72 dpi. Keep bar height independent of module width.
        height: (height * 25.4) / 72,
        paddingwidth: 11,
        includetext: false,
        backgroundcolor: background,
        barcolor: lineColor,
      })
      setFailed(false)
    } catch {
      setFailed(true)
    }
    return () => {
      target.width = 0
    }
  }, [format, text, width, height, background, lineColor])

  return (
    <>
      {failed && <BarcodeError message="条码生成失败，请检查内容和尺寸" />}
      <figure
        hidden={failed}
        className="flex max-w-full min-w-0 flex-col items-center rounded-sm py-3 font-mono leading-tight"
        style={{ backgroundColor: background, color: lineColor, gap: textMargin, fontSize }}
      >
        <canvas
          ref={canvas}
          role="img"
          aria-label={`${formats[format]} ${text}`}
          className="block h-auto max-w-full"
        />
        <figcaption
          className="max-w-full px-2 text-center wrap-anywhere whitespace-pre-wrap data-[position=top]:order-first"
          data-position={textPosition}
          style={{ fontWeight: bold ? 700 : 400 }}
        >
          {format === 'EAN13' ? (
            <span className="flex flex-wrap justify-center gap-x-3">
              <span>{text[0]}</span>
              <span>{text.slice(1, 7)}</span>
              <span>{text.slice(7)}</span>
            </span>
          ) : format === 'UPCA' ? (
            <span className="flex flex-wrap justify-center gap-x-3">
              <span>{text[0]}</span>
              <span>{text.slice(1, 6)}</span>
              <span>{text.slice(6, 11)}</span>
              <span>{text[11]}</span>
            </span>
          ) : (
            text
          )}
        </figcaption>
      </figure>
    </>
  )
}

const dimensions = [
  ['width', '条宽', 'barcode-width', 1, 8],
  ['height', '条高', 'barcode-height', 10, 300],
  ['textMargin', '文字间距', 'barcode-text-margin', 0, 80],
  ['fontSize', '字号', 'barcode-font-size', 10, 64],
] as const

const colors = [
  ['background', '底色', 'barcode-background'],
  ['lineColor', '线条颜色', 'barcode-line-color'],
] as const

function BarcodeEditor({
  example,
  update,
}: {
  example: BarcodeExample
  update: (changes: Partial<BarcodeExample>) => void
}) {
  const { id, format, text, textPosition, bold } = example
  return (
    <CollapsibleContent data-testid="barcode-editor" className="mt-3 border-t pt-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-format`}>编码类型</Label>
          <Select
            value={format}
            onValueChange={(value) => update({ format: value as BarcodeExample['format'] })}
          >
            <SelectTrigger id={`${id}-format`} data-testid="barcode-format" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="soybean-ui">
              {Object.entries(formats).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-position`}>文字位置</Label>
          <Select
            value={textPosition}
            onValueChange={(value) => update({ textPosition: value === 'top' ? 'top' : 'bottom' })}
          >
            <SelectTrigger
              id={`${id}-position`}
              data-testid="barcode-text-position"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="soybean-ui">
              <SelectItem value="top">顶部</SelectItem>
              <SelectItem value="bottom">底部</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2 grid gap-2">
          <Label htmlFor={`${id}-text`}>条码内容</Label>
          <Input
            id={`${id}-text`}
            data-testid="barcode-text"
            value={text}
            maxLength={80}
            onChange={(event) => update({ text: event.target.value })}
          />
        </div>
        {dimensions.map(([key, label, testId, min, max]) => (
          <div key={key} className="grid gap-2">
            <Label htmlFor={`${id}-${key}`}>{label} (px)</Label>
            <Input
              id={`${id}-${key}`}
              data-testid={testId}
              type="number"
              min={min}
              max={max}
              defaultValue={example[key]}
              onChange={({ currentTarget }) => {
                if (currentTarget.value && currentTarget.validity.valid) {
                  update({ [key]: currentTarget.valueAsNumber })
                }
              }}
              onBlur={({ currentTarget }) => {
                currentTarget.value = String(example[key])
              }}
            />
          </div>
        ))}
        {colors.map(([key, label, testId]) => (
          <div key={key} className="grid gap-2">
            <Label htmlFor={`${id}-${key}`}>{label}</Label>
            <Input
              id={`${id}-${key}`}
              data-testid={testId}
              type="color"
              className="cursor-pointer px-1"
              value={example[key]}
              onChange={(event) => update({ [key]: event.target.value })}
            />
          </div>
        ))}
        <div className="col-span-2 flex items-center justify-between">
          <Label htmlFor={`${id}-bold`}>文字加粗</Label>
          <Switch
            id={`${id}-bold`}
            data-testid="barcode-bold"
            checked={bold}
            onCheckedChange={(checked) => update({ bold: checked })}
          />
        </div>
      </div>
    </CollapsibleContent>
  )
}

function BarcodeTile({ initial }: { initial: BarcodeExample }) {
  const [example, setExample] = useState(initial)
  const result = validateBarcode(example.format, example.text)

  return (
    <Collapsible data-testid={`barcode-${initial.id}`} className="min-w-0 rounded-lg border p-3">
      <div className="relative flex min-h-8 items-center justify-center px-9">
        <h2 className="text-center text-base font-medium">{initial.title}</h2>
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            data-testid="barcode-edit-toggle"
            aria-label={`编辑${initial.title}`}
            title="编辑参数"
            className="absolute right-0 text-muted-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
          >
            <SlidersHorizontal aria-hidden="true" />
          </Button>
        </CollapsibleTrigger>
      </div>
      <div className="mt-2 flex min-h-40 items-center justify-center">
        {!result.valid ? (
          <BarcodeError message={result.message} />
        ) : example.background === example.lineColor ? (
          <BarcodeError message="请为底色和线条选择不同的颜色" />
        ) : (
          <BarcodePreview example={{ ...example, text: result.text }} />
        )}
      </div>
      <BarcodeEditor
        example={example}
        update={(changes) => setExample((current) => ({ ...current, ...changes }))}
      />
    </Collapsible>
  )
}

export function BarcodePage() {
  return (
    <Card data-testid="barcode-page" className="gap-4 py-5">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle>
          <h1 className="text-lg">条形码</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        <div
          data-testid="barcode-grid"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {getBarcodeExamples().map((example) => (
            <BarcodeTile key={example.id} initial={example} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
