import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from 'react'
import './FactureSignatureStamp.css'

export type FactureSignatureStampHandle = {
  /** Copy canvas into the print <img> so PDF / iOS print window include the stroke. */
  syncPrintSnapshot: () => void
}

type Props = {
  signatureLabel: string
  stampBrand: string
  stampTagline: string
  stampAddress: string
  stampPhone: string
  clearLabel: string
  hintLabel: string
}

const PAD_HEIGHT = 112

function getPointInCanvasCssPixels(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
) {
  const rect = canvas.getBoundingClientRect()
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  }
}

function applyBrush(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2.25
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
}

const FactureSignatureStamp = forwardRef<FactureSignatureStampHandle, Props>(
  function FactureSignatureStamp(
    {
      signatureLabel,
      stampBrand,
      stampTagline,
      stampAddress,
      stampPhone,
      clearLabel,
      hintLabel,
    },
    ref,
  ) {
    const padRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const imgRef = useRef<HTMLImageElement>(null)
    const drawingRef = useRef(false)
    const lastRef = useRef<{ x: number; y: number } | null>(null)

    const paintWhite = useCallback(
      (ctx: CanvasRenderingContext2D, w: number) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
        const dpr = ctx.canvas.width / w
        ctx.scale(dpr, dpr)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, PAD_HEIGHT)
        applyBrush(ctx)
      },
      [],
    )

    const sizeCanvas = useCallback(
      (preserveDrawing: boolean) => {
        const pad = padRef.current
        const canvas = canvasRef.current
        if (!pad || !canvas) return

        let w = Math.max(1, Math.floor(pad.clientWidth))
        if (w <= 1 && pad.getBoundingClientRect().width > 0) {
          w = Math.max(1, Math.floor(pad.getBoundingClientRect().width))
        }

        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
        const cw = Math.floor(w * dpr)
        const ch = Math.floor(PAD_HEIGHT * dpr)

        if (preserveDrawing && canvas.width === cw && canvas.height === ch) return

        let snapshot: string | null = null
        if (preserveDrawing && canvas.width > 0 && canvas.height > 0) {
          try {
            snapshot = canvas.toDataURL('image/png')
          } catch {
            snapshot = null
          }
        }

        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw
          canvas.height = ch
        }
        canvas.style.width = `${w}px`
        canvas.style.height = `${PAD_HEIGHT}px`

        const ctx = canvas.getContext('2d')
        if (!ctx) return

        if (snapshot) {
          const img = new Image()
          img.onload = () => {
            paintWhite(ctx, w)
            ctx.drawImage(img, 0, 0, w, PAD_HEIGHT)
            applyBrush(ctx)
          }
          img.onerror = () => paintWhite(ctx, w)
          img.src = snapshot
        } else {
          paintWhite(ctx, w)
        }
      },
      [paintWhite],
    )

    useLayoutEffect(() => {
      const pad = padRef.current
      if (!pad) return

      const run = () => sizeCanvas(false)
      run()
      const ro = new ResizeObserver(() => {
        sizeCanvas(true)
      })
      ro.observe(pad)

      let raf = 0
      if (pad.clientWidth === 0) {
        raf = requestAnimationFrame(() => {
          sizeCanvas(false)
        })
      }

      return () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
      }
    }, [sizeCanvas])

    const syncPrintSnapshot = useCallback(() => {
      const canvas = canvasRef.current
      const img = imgRef.current
      if (!canvas || !img || canvas.width === 0) return
      try {
        img.src = canvas.toDataURL('image/png')
      } catch {
        img.removeAttribute('src')
      }
    }, [])

    useImperativeHandle(ref, () => ({ syncPrintSnapshot }), [syncPrintSnapshot])

    const clearPad = useCallback(() => {
      const pad = padRef.current
      const canvas = canvasRef.current
      const img = imgRef.current
      if (!pad || !canvas) return
      const w = Math.max(1, Math.floor(pad.clientWidth))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(PAD_HEIGHT * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${PAD_HEIGHT}px`
      const ctx = canvas.getContext('2d')
      if (ctx) paintWhite(ctx, w)
      drawingRef.current = false
      lastRef.current = null
      img?.removeAttribute('src')
    }, [paintWhite])

    const startStroke = useCallback((clientX: number, clientY: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      drawingRef.current = true
      lastRef.current = getPointInCanvasCssPixels(canvas, clientX, clientY)
    }, [])

    const moveStroke = useCallback((clientX: number, clientY: number) => {
      if (!drawingRef.current) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      const last = lastRef.current
      if (!ctx || !last) return

      const p = getPointInCanvasCssPixels(canvas, clientX, clientY)
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      lastRef.current = p
    }, [])

    const endStroke = useCallback(() => {
      drawingRef.current = false
      lastRef.current = null
    }, [])

    return (
      <div className="invoice-signature-block">
        <span className="invoice-signature-label">{signatureLabel}</span>
        <div className="invoice-cachet" aria-label={hintLabel}>
          <div className="invoice-cachet-border">
            <div className="invoice-cachet-header">
              <span className="invoice-cachet-brand">{stampBrand}</span>
              <span className="invoice-cachet-tagline">{stampTagline}</span>
            </div>
            <div className="invoice-cachet-details">
              <span className="invoice-cachet-address">{stampAddress}</span>
              <span className="invoice-cachet-phone">{stampPhone}</span>
            </div>
            <div className="invoice-cachet-pad" ref={padRef}>
              <canvas
                ref={canvasRef}
                className="invoice-sig-canvas"
                aria-label={hintLabel}
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.currentTarget.setPointerCapture(e.pointerId)
                  startStroke(e.clientX, e.clientY)
                }}
                onPointerMove={(e) => {
                  if (!drawingRef.current) return
                  e.preventDefault()
                  moveStroke(e.clientX, e.clientY)
                }}
                onPointerUp={(e) => {
                  e.preventDefault()
                  endStroke()
                }}
                onPointerCancel={() => {
                  endStroke()
                }}
              />
              <img ref={imgRef} className="invoice-sig-print" alt="" />
            </div>
          </div>
        </div>
        <div className="invoice-signature-toolbar no-print">
          <button
            type="button"
            className="facture-secondary-btn invoice-sig-clear"
            onClick={clearPad}
          >
            {clearLabel}
          </button>
          <span className="invoice-sig-hint">{hintLabel}</span>
        </div>
      </div>
    )
  },
)

export default FactureSignatureStamp
