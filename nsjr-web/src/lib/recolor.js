import { createContext, useContext, useEffect, useState } from 'react'

/** Custom artwork per design (vest, briefs, bra…), provided by the store. */
export const ArtStylesCtx = createContext({})
export const useArtStyles = () => useContext(ArtStylesCtx)

export const DEFAULT_PARTS = {
  body: { mode: 'color', color: '#1f2937' }, // the fabric: changes with the colour the customer picks
  details: { mode: 'color', color: '#1f2937' }, // waistband, straps, collar…
  lines: { mode: 'fixed', color: '#1f2937' }, // outline and stitch lines: black unless changed
}
export const PART_LABELS = {
  body: ['Fabric (main body)', 'The big coloured area'],
  details: ['Bands & details', 'Waistband, straps, collar, pockets'],
  lines: ['Outline & stitch lines', 'Thin lines around and inside the garment'],
}

export const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load image'))
    img.src = src
  })

/** Reads an uploaded file, shrinks it to `max` px and keeps transparency (PNG). */
export function readArtwork(file, max = 640) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file'))
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the file'))
    reader.onload = () =>
      loadImage(reader.result).then((img) => {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
        const c = document.createElement('canvas')
        c.width = Math.round(img.naturalWidth * k)
        c.height = Math.round(img.naturalHeight * k)
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/png'))
      }, reject)
    reader.readAsDataURL(file)
  })
}

const hexToRgb = (hex) => {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b

/**
 * Guesses which parts should change colour. Dark pixels (below `threshold`) are treated as lines and stay as
 * they are; the plain white/transparent background is ignored; everything else is fabric and will recolour.
 * Returns a canvas whose alpha is 255 where the colour should change and 0 where it must stay.
 */
export function buildAutoMask(img, threshold = 70) {
  const w = img.naturalWidth || img.width
  const h = img.naturalHeight || img.height
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const d = ctx.getImageData(0, 0, w, h).data
  const isBg = (i) => d[i * 4 + 3] < 20 || (d[i * 4] > 238 && d[i * 4 + 1] > 238 && d[i * 4 + 2] > 238)
  const bg = new Uint8Array(w * h)
  const stack = []
  const push = (i) => { if (!bg[i] && isBg(i)) { bg[i] = 1; stack.push(i) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  while (stack.length) {
    const i = stack.pop()
    const x = i % w
    if (x > 0) push(i - 1)
    if (x < w - 1) push(i + 1)
    if (i >= w) push(i - w)
    if (i < w * (h - 1)) push(i + w)
  }
  const m = document.createElement('canvas')
  m.width = w
  m.height = h
  const mctx = m.getContext('2d')
  const out = mctx.createImageData(w, h)
  for (let i = 0; i < w * h; i++) {
    const keep = bg[i] || d[i * 4 + 3] < 20 || lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < threshold
    out.data[i * 4 + 3] = keep ? 0 : 255
  }
  mctx.putImageData(out, 0, 0)
  return m
}

const cache = new Map()

/** Paints the recolour area of `imageSrc` with `hex`, keeping the shading, and leaves the rest untouched. */
export async function recolor(imageSrc, maskSrc, hex, key) {
  const k = `${key}|${hex}`
  if (cache.has(k)) return cache.get(k)
  const [img, mask] = await Promise.all([loadImage(imageSrc), loadImage(maskSrc)])
  const w = img.naturalWidth
  const h = img.naturalHeight
  const grab = (source) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(source, 0, 0, w, h)
    return [c, x, x.getImageData(0, 0, w, h)]
  }
  const [canvas, ctx, pix] = grab(img)
  const m = grab(mask)[2].data
  const d = pix.data
  let sum = 0
  let n = 0
  for (let i = 0; i < w * h; i++) {
    if (m[i * 4 + 3] > 127 && d[i * 4 + 3] > 20) { sum += lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); n++ }
  }
  const mean = n ? Math.max(40, sum / n) : 200
  const [R, G, B] = hexToRgb(hex)
  for (let i = 0; i < w * h; i++) {
    const t = m[i * 4 + 3] / 255
    // plain white paper around the garment becomes see-through
    if (!t && d[i * 4] > 245 && d[i * 4 + 1] > 245 && d[i * 4 + 2] > 245) d[i * 4 + 3] = 0
    if (!t) continue
    const f = Math.min(1.5, lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / mean)
    d[i * 4] += (Math.min(255, R * f) - d[i * 4]) * t
    d[i * 4 + 1] += (Math.min(255, G * f) - d[i * 4 + 1]) * t
    d[i * 4 + 2] += (Math.min(255, B * f) - d[i * 4 + 2]) * t
  }
  ctx.putImageData(pix, 0, 0)
  const url = canvas.toDataURL('image/png')
  if (cache.size > 120) cache.delete(cache.keys().next().value)
  cache.set(k, url)
  return url
}

/** The recoloured picture for a saved custom design + colour (null while it is being prepared). */
export function useRecolored(custom, hex) {
  const key = custom ? `${custom.v}|${custom.image.length}` : ''
  const [src, setSrc] = useState(() => (custom ? cache.get(`${key}|${hex}`) || null : null))
  useEffect(() => {
    if (!custom || !hex) { setSrc(null); return undefined }
    let live = true
    recolor(custom.image, custom.mask, hex, key).then((u) => live && setSrc(u), () => live && setSrc(null))
    return () => { live = false }
  }, [key, hex]) // eslint-disable-line react-hooks/exhaustive-deps
  return custom ? src : null
}
