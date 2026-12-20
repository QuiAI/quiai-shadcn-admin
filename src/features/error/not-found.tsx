import { Link, useRouter } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

// Keep the two figures, loose plug and socket on the same 500-unit drawing plane.
function drawScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return
  const styles = getComputedStyle(canvas)
  const token = (name: string) => styles.getPropertyValue(`--color-${name}`).trim()
  const primary = token('primary')
  const ink = token('foreground')
  const fabric = token('muted-foreground')
  const shadow = token('border')
  const paper = token('background')
  const skin = `color-mix(in srgb, ${token('destructive')} 46%, ${paper})`

  context.setTransform(canvas.width / 500, 0, 0, canvas.height / 500, 0, 0)
  context.clearRect(0, 0, 500, 500)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  const fill = (color: string, outline: string) => {
    context.fillStyle = color
    context.fill(new Path2D(outline))
  }
  const line = (color: string, width: number, outline: string) => {
    context.strokeStyle = color
    context.lineWidth = width
    context.stroke(new Path2D(outline))
  }
  const oval = (color: string, x: number, y: number, rx: number, ry: number) => {
    context.beginPath()
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    context.fillStyle = color
    context.fill()
  }

  oval(token('secondary'), 249, 368, 228, 119)
  oval(shadow, 108, 352, 60, 34)
  oval(shadow, 395, 349, 61, 35)
  fill(shadow, 'M175 403 L259 355 344 403 259 452Z')

  // Socket, recessed slots and the loop of cable on the ground.
  fill(primary, 'M182 386 L259 342 336 386 V403 L259 447 182 403Z')
  fill(ink, 'M259 431 L336 386 V403 L259 447Z')
  fill(paper, 'M191 386 L259 347 328 386 259 426Z')
  fill(fabric, 'M225 386 L259 366 294 386 259 406Z')
  line(ink, 5, 'M242 385 l12 -7 M262 395 l12 -7')
  line(
    ink,
    4,
    'M220 417 L182 439 Q169 446 155 439 L104 409 Q94 403 104 396 L162 362 Q177 353 177 337 V152',
  )

  // The person holding up the cable.
  line(skin, 13, 'M83 326 V350 M122 320 V344')
  fill(primary, 'M75 344 Q84 349 90 344 L101 363 Q105 374 87 368 L75 359Z')
  fill(primary, 'M114 337 Q122 345 129 335 L149 348 Q156 358 135 356 L114 350Z')
  line(ink, 2, 'M76 359 Q91 374 100 367 M115 350 Q138 362 150 354')
  fill(ink, 'M81 195 H132 L129 330 H114 L106 228 90 336 75 334Z')
  fill(fabric, 'M106 228 L125 212 112 229 118 330 H114Z')
  line(skin, 13, 'M82 142 L66 183 39 160 M127 141 L141 178 171 157')
  fill(skin, 'M44 157 L30 141 34 152 18 145 Q17 164 40 166Z')
  fill(skin, 'M164 156 L180 141 175 151 192 145 Q192 163 167 165Z')
  fill(shadow, 'M81 129 Q74 131 66 154 L83 162 95 137Z M119 126 Q132 126 139 151 L124 158Z')
  fill(
    token('secondary'),
    'M81 129 Q107 119 124 128 Q134 134 132 201 Q110 215 80 201 Q86 178 79 151Z',
  )
  line(shadow, 3, 'M84 153 L90 165 M129 187 Q121 195 112 194')
  line(skin, 15, 'M104 111 V127')
  oval(skin, 108, 103, 16, 20)
  fill(ink, 'M101 118 Q78 94 94 82 Q104 71 119 79 Q132 80 125 94 L103 94Z')
  oval(skin, 99, 104, 4, 5)
  line(ink, 3, 'M110 102 v1 M120 102 v1 M112 114 l4 -1')

  // Second figure and the disconnected plug.
  line(skin, 13, 'M380 288 L377 333 M421 300 L423 343')
  fill(ink, 'M370 327 Q378 332 384 326 L382 341 359 352 Q351 350 370 327Z')
  fill(ink, 'M416 337 H430 L437 355 Q434 364 418 355Z')
  fill(fabric, 'M375 177 L417 169 Q430 183 429 307 L412 309 397 224 388 298 370 296Z')
  fill(ink, 'M397 224 L382 206 391 226 382 297 388 298Z')
  line(skin, 13, 'M386 132 L369 166 333 179 M412 131 Q446 161 450 198 L447 205')
  fill(primary, 'M386 123 H416 L414 163 423 181 Q401 195 374 184 L377 157 Q365 147 386 123')
  line(skin, 14, 'M396 112 V125')
  oval(ink, 397, 94, 22, 22)
  oval(skin, 391, 103, 14, 19)
  fill(ink, 'M373 91 Q368 74 384 77 Q392 61 402 76 Q417 69 414 92 L403 108 396 88Z')
  oval(skin, 403, 104, 4, 5)
  line(ink, 3, 'M383 101 v1 M393 101 v1 M388 113 l4 1')
  fill(ink, 'M267 181 L310 165 Q349 172 343 202 L304 235 267 214Z')
  fill(fabric, 'M267 181 L304 201 V235 L267 214Z')
  line(primary, 15, 'M276 196 L248 213 M296 208 L270 225')
  line(paper, 5, 'M276 193 L248 210 M296 205 L270 222')
  oval(skin, 327, 179, 14, 7)
  line(fabric, 3, 'M234 217 l-16 2 M239 205 l-16 -12 M250 198 l-4 -16')
}

export function NotFoundPage({ english, dark }: { english: boolean; dark: boolean }) {
  const router = useRouter()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    // Application applies the theme to the document in its own effect.
    const frame = requestAnimationFrame(() => {
      if (canvas.current) drawScene(canvas.current)
    })
    return () => cancelAnimationFrame(frame)
  }, [dark])

  return (
    <section
      data-testid="error-404"
      data-error-type="not-found"
      className="soybean-ui h-full bg-background text-foreground [.shell-content_&]:bg-transparent"
    >
      <div
        data-testid="not-found-page"
        className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center [.shell-content_&]:h-full [.shell-content_&]:min-h-[520px] [.shell-content_&]:px-0"
      >
        <div
          data-testid="not-found-illustration"
          className="relative aspect-square w-full max-w-[400px] shrink-0 text-primary [container-type:inline-size]"
        >
          <canvas
            ref={canvas}
            width={1000}
            height={1000}
            className="size-full"
            aria-hidden="true"
          />
          <h1 className="absolute inset-x-0 top-[9%] text-[5cqw] leading-tight font-bold text-foreground">
            Page not found
            <span className="block text-[4.4cqw] font-black tracking-wide text-primary">
              ERROR 404
            </span>
          </h1>
          <span
            aria-hidden="true"
            className="absolute top-[9%] left-[13%] -rotate-12 text-[8cqw] leading-none font-black"
          >
            !
          </span>
          <span
            aria-hidden="true"
            className="absolute top-[8%] right-[12%] rotate-12 text-[8cqw] leading-none font-black"
          >
            ?
          </span>
        </div>
        <p data-testid="not-found-description" className="text-base">
          {english
            ? 'Check the address or return to the home page.'
            : '页面不存在，请检查访问地址。'}
        </p>
        <Button asChild>
          <Link to={router.routeTree.fullPath} replace data-testid="not-found-back-home">
            {english ? 'Back to home' : '返回首页'}
          </Link>
        </Button>
      </div>
    </section>
  )
}
