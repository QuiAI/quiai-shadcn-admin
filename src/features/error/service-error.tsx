import { Link } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { errorMessages, rootPath, serviceError } from './constants'
import '@/styles/error.css'

// Keep the cabinet, tools and technician on one square drawing plane.
function drawServiceError(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const styles = getComputedStyle(canvas)
  const color = (name: string) => styles.getPropertyValue(`--color-${name}`).trim()
  const primary = color('primary')
  const ink = color('foreground')
  const steel = color('muted-foreground')
  const panel = color('card')
  const shade = color('border')
  const skin = `color-mix(in srgb, ${color('destructive')} 52%, ${panel})`
  const side = `color-mix(in srgb, ${primary} 75%, ${color('primary-foreground')})`
  ctx.setTransform(canvas.width / 500, 0, 0, canvas.height / 500, 0, 0)
  ctx.clearRect(0, 0, 500, 500)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const fill = (paint: string, path: string) => {
    ctx.fillStyle = paint
    ctx.fill(new Path2D(path))
  }
  const stroke = (paint: string, width: number, path: string) => {
    ctx.strokeStyle = paint
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
  }
  const oval = (paint: string, x: number, y: number, rx: number, ry: number) => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = paint
    ctx.fill()
  }

  oval(color('secondary'), 250, 379, 231, 112)
  oval(shade, 387, 401, 57, 33)
  fill(shade, 'M46 364 L190 282 264 324 120 408Z')

  // Open case, vents and a failed display.
  fill(primary, 'M51 157 L125 115 196 156 V283 L260 321 121 402 51 362Z')
  fill(side, 'M51 157 L121 198 V402 L51 362Z M121 326 L196 283 260 321 185 364Z')
  fill(steel, 'M68 154 L125 121 177 151 121 184Z')
  fill(panel, 'M86 141 L125 119 160 140 122 162Z')
  stroke(steel, 3, 'M96 142 l29 -17 M103 146 l29 -17 M110 150 l29 -17 M117 154 l29 -17')
  stroke(primary, 5, 'M62 177 V278 M74 185 V286 M109 207 V307')
  for (const y of [297, 319, 341]) {
    oval(ink, 61, y, 4, 5)
    stroke(ink, 9, `M76 ${y + 9} l34 20`)
    stroke(side, 2, `M76 ${y + 9} l34 20`)
  }
  fill(panel, 'M129 203 L188 169 V235 L129 269Z')
  stroke(ink, 3, 'M142 210 l8 7 M142 220 l8 -15 M166 196 l8 7 M166 206 l8 -15 M142 238 l33 -19')
  stroke(ink, 2, 'M161 228 v8 q4 6 8 -4 v-9')
  stroke(panel, 6, 'M133 281 l51 -30 M133 294 l51 -30 M147 300 l37 -21')
  oval(panel, 134, 311, 3, 4)
  fill(steel, 'M130 325 L188 291 V352 L130 386Z')
  stroke(panel, 2, 'M135 331 l22 -13 v12 l-22 13Z M135 349 l22 -13 v25 l-22 13Z')
  stroke(ink, 2, 'M178 349 c-15 -14 8 -22 6 -7 s-15 16 -6 0 s17 -7 18 5 s7 12 12 2')
  stroke(steel, 3, 'M222 220 Q249 215 252 191')

  // Spanner, screwdriver and spare gears.
  stroke(steel, 8, 'M246 375 L294 347')
  fill(
    steel,
    'M234 376 Q234 367 249 369 L254 376 Q246 387 235 381 L245 378 244 374Z M284 348 Q284 337 303 341 L293 345 294 349 305 347 Q303 356 289 354Z',
  )
  stroke(steel, 5, 'M208 442 L274 403')
  stroke(primary, 15, 'M257 414 L287 396')
  stroke(side, 3, 'M263 414 L287 400')
  for (const [x, y, radius] of [
    [155, 415, 16],
    [196, 391, 12],
  ] as const) {
    oval(primary, x, y, radius + 3, radius * 0.8)
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5
      oval(primary, x + radius * Math.cos(angle), y + radius * 0.7 * Math.sin(angle), 6, 5)
    }
    oval(shade, x, y, radius * 0.4, radius * 0.2)
  }

  // Technician scratching his head.
  fill(
    ink,
    'M365 380 L383 382 V396 Q348 416 344 403 Q341 398 355 393Z M408 389 L424 391 V409 Q413 427 398 419 Q394 414 408 400Z',
  )
  stroke(steel, 2, 'M356 392 l10 3 M361 389 l10 3 M406 402 l11 2 M404 406 l10 2')
  stroke(skin, 15, 'M373 182 L342 214 321 181 M421 178 L448 154 414 125')
  fill(
    skin,
    'M326 192 Q300 178 306 161 L320 174 319 162 Q330 169 331 185Z M419 121 Q393 107 391 117 L413 133Z',
  )
  fill(
    shade,
    'M370 170 Q395 158 424 162 Q425 176 435 181 L415 205 V232 H364 V198 L356 210 344 197Z',
  )
  fill(
    steel,
    'M365 184 H405 V221 Q405 227 416 226 L424 395 407 397 390 272 383 386 365 385 Q359 271 365 184Z',
  )
  stroke(ink, 6, 'M371 188 Q371 172 377 169 M400 188 Q400 174 406 171')
  fill(ink, 'M372 196 H394 V208 Q383 224 372 208Z M390 272 L374 261 387 276 384 352Z')
  stroke(skin, 15, 'M390 153 V169')
  oval(skin, 387, 143, 18, 22)
  fill(ink, 'M369 143 Q363 114 388 117 Q401 120 405 138 Q438 160 405 156 L395 134 375 131Z')
  oval(skin, 405, 148, 5, 6)
  stroke(ink, 3, 'M374 141 v1 M389 143 v1 M381 155 l4 1')
}

function ServiceErrorIllustration({ title, dark }: { title: string; dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    // Read theme tokens after Application updates the document's dark class.
    const frame = requestAnimationFrame(() => {
      if (canvas.current) drawServiceError(canvas.current)
    })
    return () => cancelAnimationFrame(frame)
  }, [dark])

  return (
    <div
      data-testid="error-500-illustration"
      className="relative aspect-square w-full max-w-[400px] shrink-0 [container-type:inline-size]"
    >
      <canvas ref={canvas} width={1000} height={1000} className="size-full" aria-hidden="true" />
      <h1 className="absolute top-[9%] left-[41%] w-[25%] -skew-y-[30deg] font-black uppercase">
        <span
          data-testid="error-500-status"
          className="block scale-x-90 text-[14cqw] leading-none tracking-tight text-primary"
        >
          {serviceError.code}
        </span>
        <span className="block text-[3.2cqw] leading-tight text-foreground">{title}</span>
      </h1>
    </div>
  )
}

export function ServiceErrorPage({ english, dark }: { english: boolean; dark: boolean }) {
  const messages = errorMessages[english ? 'en' : 'zh']
  return (
    <section
      data-testid="error-500-page"
      data-error-type={serviceError.type}
      className="soybean-ui h-full min-h-[520px] text-foreground"
    >
      <div className="permission-page gap-6">
        <ServiceErrorIllustration title={messages.title} dark={dark} />
        <p data-testid="error-500-description" className="text-base">
          {messages.description}
        </p>
        <Button asChild>
          <Link to={rootPath} replace data-testid="error-500-back-home">
            {messages.backHome}
          </Link>
        </Button>
      </div>
    </section>
  )
}
