import { Children, cloneElement, isValidElement, memo } from 'react'
import { useMemo } from 'react'
import { DEFAULT_PARTS, piecesOf, pieceColors, useArtStyles, useRecoloredPieces } from '../lib/recolor.js'

// Lightweight SVG garment illustrations used until real product photos are uploaded.
function shade(hex, amt) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  const clamp = (v) => Math.max(0, Math.min(255, v))
  const r = clamp((n >> 16) + amt)
  const g = clamp(((n >> 8) & 255) + amt)
  const b = clamp((n & 255) + amt)
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}
const isLight = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 200
}

const shapes = {
  tshirt: (f, s, d) => (
    <>
      <path d="M62 42 L82 32 Q100 48 118 32 L138 42 L168 72 L150 92 L138 82 L138 172 L62 172 L62 82 L50 92 L32 72 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M82 32 Q100 48 118 32" fill="none" stroke={s} strokeWidth="3" />
    </>
  ),
  shirt: (f, s, d) => (
    <>
      <path d="M62 40 L82 30 L100 46 L118 30 L138 40 L166 124 L148 130 L138 90 L138 174 L62 174 L62 90 L52 130 L34 124 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M82 30 L100 46 L91 58 L77 37 Z M118 30 L100 46 L109 58 L123 37 Z" fill={d(-18)} stroke={s} strokeWidth="2" strokeLinejoin="round" />
      <line x1="100" y1="50" x2="100" y2="174" stroke={s} strokeWidth="1.5" />
      {[70, 92, 114, 136, 158].map((y) => <circle key={y} cx="104" cy={y} r="2.4" fill={s} />)}
      <path d="M70 70 h18 v14 h-18 z" fill="none" stroke={s} strokeWidth="1.5" />
    </>
  ),
  kurti: (f, s, d) => (
    <>
      <path d="M72 30 Q100 44 128 30 L148 44 L166 98 L150 104 L140 72 L142 110 L156 180 L44 180 L58 110 L60 72 L50 104 L34 98 L52 44 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M90 38 L100 66 L110 38" fill="none" stroke={s} strokeWidth="2" />
      <path d="M48 168 Q100 178 152 168" fill="none" stroke="#eaaa00" strokeWidth="4" />
      {[80, 95, 110, 125].map((y, i) => <circle key={y} cx={i % 2 ? 92 : 108} cy={y} r="3" fill="#eaaa00" opacity=".9" />)}
    </>
  ),
  saree: (f, s, d) => (
    <>
      <path d="M80 30 Q100 22 120 30 L128 70 L152 180 L48 180 L72 70 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M120 30 L128 70 L74 150 L60 132 Z" fill={d(-28)} stroke={s} strokeWidth="2" strokeLinejoin="round" />
      <path d="M124 52 L68 140" stroke="#eaaa00" strokeWidth="4" />
      <path d="M50 170 L150 170" stroke="#eaaa00" strokeWidth="6" />
      <path d="M52 162 L148 162" stroke="#eaaa00" strokeWidth="1.5" strokeDasharray="4 4" />
    </>
  ),
  pants: (f, s, d) => (
    <>
      <path d="M66 30 L134 30 L142 178 L110 178 L100 82 L90 178 L58 178 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="66" y="30" width="68" height="12" fill={d(-20)} stroke={s} strokeWidth="2" />
      <path d="M100 42 L100 70 M76 48 Q84 60 96 56 M124 48 Q116 60 104 56" fill="none" stroke={s} strokeWidth="1.5" />
    </>
  ),
  shorts: (f, s, d) => (
    <>
      <path d="M58 52 L142 52 L150 136 L106 140 L100 94 L94 140 L50 136 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="58" y="52" width="84" height="12" fill={d(-20)} stroke={s} strokeWidth="2" />
      <path d="M100 64 L100 88" stroke={s} strokeWidth="1.5" />
    </>
  ),
  frock: (f, s, d) => (
    <>
      <circle cx="74" cy="40" r="12" fill={d(-15)} stroke={s} strokeWidth="2" />
      <circle cx="126" cy="40" r="12" fill={d(-15)} stroke={s} strokeWidth="2" />
      <path d="M80 32 L92 28 Q100 40 108 28 L120 32 L124 72 L162 166 Q100 184 38 166 L76 72 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="74" y="70" width="52" height="9" rx="4" fill="#eaaa00" />
      <path d="M48 160 Q100 176 152 160" fill="none" stroke={d(40)} strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
    </>
  ),
  veshti: (f, s, d) => (
    <>
      <path d="M44 56 L156 56 L150 178 L50 178 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 56 L92 178 M100 56 L116 178" stroke={s} strokeWidth="1.5" opacity=".5" />
      <rect x="44" y="56" width="112" height="10" fill={d(-12)} stroke={s} strokeWidth="1.5" />
      <path d="M50 164 L150 164" stroke="#eaaa00" strokeWidth="7" />
      <path d="M50 152 L150 152" stroke="#eaaa00" strokeWidth="2" />
    </>
  ),
  hoodie: (f, s, d) => (
    <>
      <path d="M70 46 Q100 6 130 46" fill={d(-15)} stroke={s} strokeWidth="2.5" />
      <path d="M62 44 L84 36 Q100 52 116 36 L138 44 L166 128 L148 134 L138 92 L138 174 L62 174 L62 92 L52 134 L34 128 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M78 130 h44 l6 26 h-56 z" fill={d(-12)} stroke={s} strokeWidth="2" />
      <path d="M94 50 L92 82 M106 50 L108 82" stroke={s} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  vest: (f, s, d) => (
    <>
      <path d="M72 30 L84 30 Q100 66 116 30 L128 30 Q130 62 146 78 L146 172 L54 172 L54 78 Q70 62 72 30 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 160 L142 160" stroke={s} strokeWidth="1.5" opacity=".5" />
    </>
  ),
  briefs: (f, s, d) => (
    <>
      <path d="M50 66 L150 66 L148 94 Q116 108 112 146 L88 146 Q84 108 52 94 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="50" y="66" width="100" height="13" fill={d(-20)} stroke={s} strokeWidth="2" />
      <path d="M100 82 Q86 104 92 144 M100 82 Q114 104 108 144" fill="none" stroke={s} strokeWidth="1.5" opacity=".6" />
    </>
  ),
  trunks: (f, s, d) => (
    <>
      <path d="M54 58 L146 58 L152 132 L112 136 L100 106 L88 136 L48 132 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="54" y="58" width="92" height="14" fill={d(-22)} stroke={s} strokeWidth="2" />
      <path d="M100 72 L100 106 M100 76 Q84 94 94 108 M100 76 Q116 94 106 108" fill="none" stroke={s} strokeWidth="1.5" opacity=".6" />
    </>
  ),
  bra: (f, s, d) => (
    <>
      <path d="M62 96 L70 40 M138 96 L130 40" fill="none" stroke={s} strokeWidth="4" strokeLinecap="round" />
      <path d="M46 100 Q60 70 100 104 Q140 70 154 100 Q154 132 126 132 Q108 132 100 116 Q92 132 74 132 Q46 132 46 100 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M46 120 L34 116 M154 120 L166 116" stroke={s} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  dupatta: (f, s, d) => (
    <>
      <path d="M40 40 Q100 70 160 40 L150 150 Q100 120 50 150 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M44 56 Q100 84 156 56" fill="none" stroke="#eaaa00" strokeWidth="3" />
      <path d="M52 138 Q100 110 148 138" fill="none" stroke="#eaaa00" strokeWidth="3" />
      {[56, 72, 88, 104, 120, 136].map((x, i) => <line key={x} x1={x} y1={150 - (i > 2 ? (5 - i) * 4 : i * 4) + 0} x2={x} y2={166 - (i > 2 ? (5 - i) * 4 : i * 4)} stroke={s} strokeWidth="2" />)}
      {[70, 100, 130].map((x) => <circle key={x} cx={x} cy="96" r="5" fill={d(45)} />)}
    </>
  ),
  cap: (f, s, d) => (
    <>
      <path d="M48 120 Q50 52 104 50 Q152 52 154 120 Z" fill={f} stroke={s} strokeWidth="2.5" />
      <path d="M48 120 Q120 108 176 128 Q150 142 100 134 Q66 130 48 120 Z" fill={d(-22)} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="102" cy="50" r="5" fill={d(-30)} />
      <path d="M102 54 Q84 80 80 118 M102 54 Q122 80 126 118" fill="none" stroke={s} strokeWidth="1.5" opacity=".6" />
    </>
  ),
}

// Editor mode: the shapes are drawn with the part names instead of colours ('body', 'lines', 'detail:-20'); this
// swaps in the real colours and tags every piece with the part it belongs to, so a click can pick that part.
function tag(node, ctx) {
  if (Array.isArray(node)) return node.map((n) => tag(n, ctx))
  if (!isValidElement(node)) return node
  const p = node.props
  const next = {}
  let part
  const detail = (v) => typeof v === 'string' && v.startsWith('detail:')
  if (p.fill === 'body') { next.fill = ctx.fill; part = 'body' }
  else if (detail(p.fill)) { next.fill = ctx.d(Number(p.fill.slice(7))); part = 'details' }
  if (p.stroke === 'lines') { next.stroke = ctx.stroke; part = part || 'lines' }
  else if (detail(p.stroke)) { next.stroke = ctx.d(Number(p.stroke.slice(7))); part = part || 'details' }
  if (part) next['data-part'] = part
  if (p.children !== undefined) next.children = Children.count(p.children) ? tag(p.children, ctx) : p.children
  return cloneElement(node, next)
}

const EDIT_CSS = `
.art-edit [data-part]{cursor:pointer;transition:filter .15s}
.art-edit [data-part]:hover{filter:brightness(1.07)}
.art-edit[data-selected="body"] [data-part="body"],
.art-edit[data-selected="details"] [data-part="details"],
.art-edit[data-selected="lines"] [data-part="lines"]{filter:drop-shadow(0 0 1.5px #7c3aed) drop-shadow(0 0 5px rgba(124,58,237,.75))}`

function ProductArt({ art = 'tshirt', color = '#3a0f34', className = '', label, styleOverride, editable = false, selected = null, onPick, partColors }) {
  const styles = useArtStyles()
  const st = styleOverride || styles?.[art]
  const parts = { ...DEFAULT_PARTS, ...st?.parts }
  const colors = useMemo(() => (st?.custom ? pieceColors(piecesOf(st.custom), color, partColors) : {}), [st?.custom, color, partColors])
  const recolored = useRecoloredPieces(st?.custom, colors)
  const bg = 'var(--art-bg)' // Ice Silver, or charcoal in the dark theme

  // The admin uploaded their own artwork for this design: show it in the chosen colour
  if (st?.custom) {
    return (
      <div className={`flex h-full w-full items-center justify-center p-[6%] ${className}`} style={{ background: bg }} role="img" aria-label={label || art}>
        {recolored && <img src={recolored} alt="" className="max-h-full max-w-full object-contain" draggable="false" />}
      </div>
    )
  }

  const fill = parts.body.mode === 'fixed' ? parts.body.color : color
  const d = (amt) => (parts.details.mode === 'fixed' ? parts.details.color : shade(fill, amt))
  const stroke = parts.lines.mode === 'fixed' ? parts.lines.color : isLight(color) ? '#94a3b8' : shade(color, -45)
  const render = shapes[art] || shapes.tshirt
  if (editable) {
    const ctx = { fill, stroke, d }
    return (
      <svg viewBox="0 -25 200 250" preserveAspectRatio="xMidYMid slice" className={`art-edit block h-full w-full ${className}`} data-selected={selected || ''} role="img" aria-label={label || art}
        onClick={(e) => { const hit = e.target.closest?.('[data-part]'); onPick?.(hit ? hit.getAttribute('data-part') : null) }}>
        <style>{EDIT_CSS}</style>
        <rect y="-25" width="200" height="250" style={{ fill: bg }} />
        <circle cx="160" cy="34" r="46" fill="#fff" opacity=".35" />
        <circle cx="30" cy="180" r="38" fill="#fff" opacity=".25" />
        <ellipse cx="100" cy="186" rx="58" ry="6" fill="#000" opacity=".06" />
        <g className="art-shape">{tag(render('body', 'lines', (amt) => `detail:${amt}`), ctx)}</g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 -25 200 250" preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role="img" aria-label={label || art}>
      <rect y="-25" width="200" height="250" style={{ fill: bg }} />
      <circle cx="160" cy="34" r="46" fill="#fff" opacity=".35" />
      <circle cx="30" cy="180" r="38" fill="#fff" opacity=".25" />
      <ellipse cx="100" cy="186" rx="58" ry="6" fill="#000" opacity=".06" />
      <g className="art-shape">{render(fill, stroke, d)}</g>
    </svg>
  )
}

export default memo(ProductArt)

/**
 * Shows an uploaded photo if there is one, otherwise the illustration.
 * With `colorName` it uses that colour's photo, then the general photos (never another colour's).
 */
export function ProductImage({ product, image, color, colorName, art, className = '', alt, partColors }) {
  const byColor = product?.colorImages || {}
  // useDesign: the colour-changing design image (Admin → Image Customizer) replaces the general photos
  const general = product?.useDesign ? undefined : product?.images?.[0]
  const src = image || (colorName ? byColor[colorName]?.[0] : undefined) || general
    || (colorName || product?.useDesign ? undefined : Object.values(byColor).find((list) => list.length)?.[0])
  if (src) return <img src={src} alt={alt || product?.name || ''} loading="lazy" decoding="async" className={`h-full w-full object-cover ${className}`} />
  return <ProductArt art={art || product?.art} color={color || product?.colors?.[0]?.hex} className={className} label={alt || product?.name} partColors={partColors} />
}
