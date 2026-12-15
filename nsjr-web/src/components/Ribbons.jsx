// Full-page backdrop of flowing fabric ribbons. It stays put while the page scrolls over it.
// Each ribbon is painted once onto a canvas and then only moved with CSS transforms, so the
// graphics card shifts a ready-made picture and scrolling stays smooth. Colours: index.css / dark.css.
import { memo, useLayoutEffect, useRef } from 'react'
import { useTheme } from '../lib/theme.js'

// Each edge is a start point followed by two cubic curves (control, control, end).
const RIBBONS = [
  { id: 'a', top: [[220, 700], [430, 560], [520, 640], [700, 450], [880, 260], [960, 250], [1240, 30]], bottom: [[330, 700], [520, 640], [640, 500], [790, 500], [940, 500], [1090, 250], [1240, 200]] },
  { id: 'b', top: [[300, 660], [480, 640], [620, 350], [790, 330], [960, 310], [1010, 130], [1240, 110]], bottom: [[470, 700], [610, 560], [640, 500], [830, 470], [1020, 440], [1080, 360], [1240, 330]] },
  { id: 'c', top: [[520, 690], [660, 610], [700, 420], [890, 400], [1080, 380], [1110, 240], [1240, 230]], bottom: [[640, 700], [760, 690], [850, 560], [970, 560], [1090, 560], [1160, 470], [1240, 430]] },
]
const path = (p) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]} C${p[4]} ${p[5]} ${p[6]}`
const between = (a, b, t) => a.map((pt, i) => [0, 1].map((k) => Math.round(pt[k] + (b[i][k] - pt[k]) * t)))
const shape = ({ top, bottom }) => {
  const r = [...bottom].reverse()
  return `${path(top)} L${r[0]} C${r[1]} ${r[2]} ${r[3]} C${r[4]} ${r[5]} ${r[6]} Z`
}

const SCALE = 1.5 // canvas pixels per drawing unit

function paint(canvas, r) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const css = getComputedStyle(document.documentElement)
  const color = (name, alpha) => {
    const hex = css.getPropertyValue(name).trim()
    return alpha === 1 ? hex : `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`
  }
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
  ctx.clearRect(0, 0, 1200, 640)
  const fill = ctx.createLinearGradient(0, 640, 1200, 0)
  fill.addColorStop(0, color(`--ribbon-${r.id}1`, 0.15))
  fill.addColorStop(0.45, color(`--ribbon-${r.id}1`, 1))
  fill.addColorStop(1, color(`--ribbon-${r.id}2`, 0.85))
  ctx.globalAlpha = 0.9
  ctx.fillStyle = fill
  ctx.fill(new Path2D(shape(r)))
  ctx.globalAlpha = Number(css.getPropertyValue('--strand-alpha')) || 0.38
  ctx.strokeStyle = color('--strand', 1)
  ctx.lineWidth = 0.8
  for (let i = 1; i < 12; i++) ctx.stroke(new Path2D(path(between(r.top, r.bottom, i / 12))))
}

function Ribbons() {
  const { dark } = useTheme()
  const canvases = useRef([])
  useLayoutEffect(() => { RIBBONS.forEach((r, i) => paint(canvases.current[i], r)) }, [dark])

  return (
    <div className="ribbons no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="ribbon-glow absolute inset-0" />
      {RIBBONS.map((r, i) => (
        <div key={r.id} className={`ribbon ribbon-${r.id} absolute -inset-[7%] top-[55%] md:-top-[7%]`}>
          <canvas ref={(el) => { canvases.current[i] = el }} width={1200 * SCALE} height={640 * SCALE} className="h-full w-full object-cover object-right" />
        </div>
      ))}
      {/* keeps text on the left easy to read */}
      <div className="absolute inset-0 bg-linear-to-r from-(--hero-bg) via-(--hero-bg)/30 to-transparent" />
    </div>
  )
}

export default memo(Ribbons)
