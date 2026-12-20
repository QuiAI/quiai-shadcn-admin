import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { copyText, getCopyFeedback } from './logic'

type CopyStatus = Parameters<typeof getCopyFeedback>[0]

export function CopyPage() {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<CopyStatus>('idle')
  const copying = status === 'copying'
  const hasError = status === 'empty' || status === 'unavailable' || status === 'failed'

  async function handleCopy() {
    if (copying) return
    setStatus('copying')
    try {
      const clipboard = text ? navigator.clipboard : undefined
      setStatus(await copyText(text, clipboard?.writeText?.bind(clipboard)))
    } catch {
      setStatus('failed')
    }
  }

  return (
    <Card data-testid="copy-card" className="gap-3 py-4">
      <CardHeader className="gap-0 px-4 sm:px-5">
        <CardTitle className="text-base">文本复制</CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-5">
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void handleCopy()
          }}
        >
          <Input
            data-testid="copy-input"
            aria-label="要复制的内容"
            placeholder="请输入要复制的内容吧"
            aria-describedby="copy-feedback"
            aria-invalid={status === 'empty'}
            readOnly={copying}
            value={text}
            onChange={(event) => {
              if (copying) return
              setText(event.currentTarget.value)
              setStatus('idle')
            }}
          />
          <Button data-testid="copy-button" type="submit" disabled={copying}>
            复制
          </Button>
        </form>
        <p
          id="copy-feedback"
          data-testid="copy-feedback"
          role="status"
          aria-atomic="true"
          className={`mt-2 text-sm whitespace-pre-wrap wrap-anywhere empty:mt-0 ${hasError ? 'text-destructive' : 'text-primary'}`}
        >
          {getCopyFeedback(status, text)}
        </p>
        <Input
          data-testid="copy-paste-input"
          className="mt-3"
          aria-label="粘贴核对"
          placeholder="在此粘贴核对复制内容"
          onFocus={(event) => event.currentTarget.select()}
        />
      </CardContent>
    </Card>
  )
}
