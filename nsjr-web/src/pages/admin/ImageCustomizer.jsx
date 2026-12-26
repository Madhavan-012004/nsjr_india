import { useEffect, useRef, useState } from 'react'
import { Upload, Trash2, Wand2, Brush, Eraser, Save, RotateCcw, Undo2, Redo2, ZoomIn, ZoomOut, Lock, Palette, MousePointerClick, Layers, Crop, Scissors, Square, Plus } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel } from '../../components/admin.jsx'
import ProductArt from '../../components/ProductArt.jsx'
import { Button, Toggle, cx } from '../../components/ui.jsx'
import { ART_TYPES } from '../../data/seed.js'
import { DEFAULT_PARTS, PART_LABELS, buildAutoMask, labelRegions, loadImage, pieceColors, piecesOf, readArtwork, recolorPieces } from '../../lib/recolor.js'

const ART_NAMES = { vest: 'Vest (Bunion)', briefs: 'Briefs', trunks: 'Trunks', bra: 'Bra', tshirt: 'T-Shirt', shorts: 'Shorts', pants: 'Pants', frock: 'Frock' }
const DESIGNS = [...new Set([...ART_TYPES, 'trunks'])]
const FIXED_PRESETS = ['#111827', '#ffffff', '#6b7280', '#eab308', '#1e3a8a', '#dc2626', '#16a34a', '#ec4899']
const PART_HELP = {
  body: 'The big area of the garment.',
  details: 'Waistband, straps, collar and pockets.',
  lines: 'The outline and stitch lines.',
}
const SWATCHES = [['Black', '#1f2937'], ['Red', '#dc2626'], ['Blue', '#2563eb'], ['Green', '#16a34a'], ['Yellow', '#eab308'], ['Pink', '#ec4899'], ['Navy Blue', '#1e3a8a'], ['Grey', '#6b7280']]

export default function ImageCustomizer() {
  const { db, saveSettings } = useStore()
  const { toast } = useToast()
  const [art, setArt] = useState(DESIGNS[0])
  const saved = db.settings.artStyles?.[art]
  const [parts, setParts] = useState({ ...DEFAULT_PARTS, ...saved?.parts })
  const [custom, setCustom] = useState(saved?.custom || null) // { image, mask, v }
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    const s = db.settings.artStyles?.[art]
    setParts({ ...DEFAULT_PARTS, ...s?.parts })
    setCustom(s?.custom || null)
    setDirty(false)
  }, [art]) // eslint-disable-line react-hooks/exhaustive-deps

  // Every change can be undone and redone (colour drags count as one step)
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const lastPush = useRef(0)
  const push = (next, merge) => {
    const now = Date.now()
    if (!(merge && now - lastPush.current < 700)) setPast((h) => [...h.slice(-49), parts])
    lastPush.current = now
    setFuture([])
    setParts(next)
    setDirty(true)
  }
  const setPart = (k, patch, merge) => push({ ...parts, [k]: { ...parts[k], ...patch } }, merge)
  const undo = () => { if (!past.length) return; setFuture((f) => [parts, ...f]); setParts(past[past.length - 1]); setPast((h) => h.slice(0, -1)); setDirty(true) }
  const redo = () => { if (!future.length) return; setPast((h) => [...h, parts]); setParts(future[0]); setFuture((f) => f.slice(1)); setDirty(true) }
  useEffect(() => { setPast([]); setFuture([]) }, [art])
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || /input|textarea/i.test(e.target.tagName)) return
      e.preventDefault()
      e.shiftKey ? redo() : undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const save = () => {
    saveSettings('artStyles', { [art]: { parts, custom } })
    setDirty(false)
    toast(`${ART_NAMES[art] || art} design saved`)
  }
  const reset = () => { push({ ...DEFAULT_PARTS }); setCustom(null) }
  const draft = { parts, custom }

  return (
    <div className="animate-fade-up space-y-4 pb-20">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Image Customizer</h2>
        <p className="text-sm text-slate-500">Choose what changes colour and what stays fixed in each product picture. Customers see the picture change as they pick a colour.</p>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {DESIGNS.map((a) => (
          <button key={a} onClick={() => setArt(a)} className={cx('flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition', art === a ? 'bg-brand-800 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50')}>
            {ART_NAMES[a] || a}
            {db.settings.artStyles?.[a] && <span className={cx('h-1.5 w-1.5 rounded-full', art === a ? 'bg-white' : 'bg-brand-600')} title="Customised" />}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <DesignEditor art={art} parts={parts} setPart={setPart} undo={undo} redo={redo} canUndo={past.length > 0} canRedo={future.length > 0} />

        <ArtworkEditor key={art} art={art} custom={custom} onChange={(c) => { setCustom(c); setDirty(true) }} draft={draft} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 lg:left-64">
        <div className="mx-auto flex max-w-7xl items-center justify-end gap-2">
          <Button variant="outline" onClick={reset}><RotateCcw size={16} /> Reset to default</Button>
          <Button disabled={!dirty} onClick={save}><Save size={16} /> Save {ART_NAMES[art] || art}</Button>
        </div>
      </div>
    </div>
  )
}

/**
 * Upload your own picture, cut it into parts (click an area, paint, or drag a box) and say, for each part, whether it
 * keeps a fixed colour or takes the colour the customer picks.
 */
const TINTS = ['#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#6366f1', '#84cc16', '#06b6d4', '#d946ef']
const newId = () => `p${Math.random().toString(36).slice(2, 7)}`

function ArtworkEditor({ art, custom, onChange }) {
  const { toast } = useToast()
  const base = useRef(null)
  const over = useRef(null)
  const masks = useRef(new Map()) // piece id -> canvas (alpha = the part)
  const regions = useRef(null) // areas enclosed by the picture's lines
  const imgEl = useRef(null)
  const drag = useRef(null)
  const [image, setImage] = useState(custom?.image || '')
  const [pieces, setPieces] = useState(() => piecesOf(custom).map(({ mask, ...m }) => m))
  const [sel, setSel] = useState(() => piecesOf(custom)[0]?.id || null)
  const [threshold, setThreshold] = useState(70)
  const [tool, setTool] = useState('wand')
  const [size, setSize] = useState(24)
  const [marquee, setMarquee] = useState(null)
  const [previews, setPreviews] = useState([])
  const [ready, setReady] = useState(false)
  const piecesRef = useRef(pieces)
  piecesRef.current = pieces
  const selRef = useRef(sel)
  selRef.current = sel
  const marqueeRef = useRef(null)
  marqueeRef.current = marquee

  const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
  const tintOf = (id) => TINTS[Math.max(0, piecesRef.current.findIndex((p) => p.id === id)) % TINTS.length]

  function paint() {
    const o = over.current
    if (!o || !imgEl.current) return
    const x = o.getContext('2d')
    x.clearRect(0, 0, o.width, o.height)
    piecesRef.current.forEach((p) => {
      const m = masks.current.get(p.id)
      if (!m) return
      const t = blank(o.width, o.height)
      const tx = t.getContext('2d')
      tx.drawImage(m, 0, 0)
      tx.globalCompositeOperation = 'source-in'
      tx.fillStyle = tintOf(p.id)
      tx.fillRect(0, 0, t.width, t.height)
      x.globalAlpha = p.id === selRef.current ? 0.62 : 0.32
      x.drawImage(t, 0, 0)
    })
    x.globalAlpha = 1
    const mq = marqueeRef.current
    if (mq) {
      x.strokeStyle = '#7c3aed'; x.lineWidth = Math.max(2, o.width / 200); x.setLineDash([10, 6])
      x.strokeRect(mq.x, mq.y, mq.w, mq.h); x.setLineDash([])
    }
  }

  const snapshot = () => ({ image, pieces: piecesRef.current.map((p) => ({ ...p, mask: masks.current.get(p.id)?.toDataURL('image/png') })).filter((p) => p.mask), v: Date.now() })
  const commit = (imgSrc = image) => {
    const snap = snapshot()
    onChange(snap.pieces.length ? { ...snap, image: imgSrc } : null)
  }
  async function refreshPreviews() {
    const snap = snapshot()
    if (!snap.pieces.length) { setPreviews([]); return }
    const key = `draft${Date.now()}`
    const out = await Promise.all(SWATCHES.slice(0, 4).map(async ([n, hex]) => [n, await recolorPieces(snap.image, snap.pieces, pieceColors(snap.pieces, hex), key)]))
    setPreviews(out)
  }
  const touch = () => { paint(); refreshPreviews(); commit() }

  // (Re)build the editor whenever the picture changes
  useEffect(() => {
    let live = true
    if (imgSkip.current) { imgSkip.current = false; return undefined } // a crop already rebuilt everything
    if (!image) { setReady(false); setPreviews([]); return undefined }
    loadImage(image).then(async (img) => {
      if (!live) return
      imgEl.current = img
      const w = img.naturalWidth
      const h = img.naturalHeight
      base.current.width = w; base.current.height = h
      base.current.getContext('2d').drawImage(img, 0, 0)
      over.current.width = w; over.current.height = h
      regions.current = labelRegions(img, threshold)
      masks.current = new Map()
      if (custom?.image === image && piecesOf(custom).length) {
        await Promise.all(piecesOf(custom).map(async (p) => {
          const m = await loadImage(p.mask)
          const c = blank(w, h); c.getContext('2d').drawImage(m, 0, 0); masks.current.set(p.id, c)
        }))
      } else {
        // a fresh picture starts as one part (the fabric) found by its outlines
        const id = 'body'
        masks.current.set(id, buildAutoMask(img, threshold))
        setPieces([{ id, name: 'Fabric', mode: 'color', color: '#1f2937', customer: false }])
        piecesRef.current = [{ id, name: 'Fabric', mode: 'color', color: '#1f2937', customer: false }]
        setSel(id); selRef.current = id
      }
      if (!live) return
      setReady(true); paint(); refreshPreviews()
      if (!(custom?.image === image)) commit()
    }, () => toast('Could not open that image', 'error'))
    return () => { live = false }
  }, [image]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { paint() }, [sel, marquee, pieces]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Gives these pixels to the selected part and takes them from every other. */
  function assign(test, mode = 'add') {
    const id = selRef.current
    const w = over.current.width
    const h = over.current.height
    if (!id || !masks.current.get(id)) { toast('Add or select a part first', 'info'); return }
    masks.current.forEach((c, pid) => {
      const x = c.getContext('2d', { willReadFrequently: true })
      const im = x.getImageData(0, 0, w, h)
      for (let i = 0; i < w * h; i++) {
        if (!test(i)) continue
        if (pid === id) im.data[i * 4 + 3] = mode === 'add' ? 255 : 0
        else if (mode === 'add') im.data[i * 4 + 3] = 0
      }
      x.putImageData(im, 0, 0)
    })
  }

  const point = (e) => {
    const r = over.current.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * over.current.width, ((e.clientY - r.top) / r.height) * over.current.height]
  }
  const stampBrush = (e) => {
    const [x, y] = point(e)
    const k = over.current.width / over.current.getBoundingClientRect().width
    const id = selRef.current
    masks.current.forEach((c, pid) => {
      const cx = c.getContext('2d')
      const add = tool === 'brush'
      cx.globalCompositeOperation = add && pid === id ? 'source-over' : 'destination-out'
      if (!add && pid !== id) return
      cx.fillStyle = '#000'
      cx.beginPath(); cx.arc(x, y, (size * k) / 2, 0, Math.PI * 2); cx.fill()
      cx.globalCompositeOperation = 'source-over'
    })
    paint()
  }
  const onDown = (e) => {
    if (!ready) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = point(e)
    if (tool === 'wand') {
      const R = regions.current
      const lab = R.labels[Math.floor(y) * R.w + Math.floor(x)]
      if (!lab) { toast('Click inside an area of the garment (not on a line)', 'info'); return }
      assign((i) => R.labels[i] === lab)
      touch(); return
    }
    drag.current = { x, y, brush: tool === 'brush' || tool === 'eraser' }
    if (drag.current.brush) stampBrush(e)
  }
  const onMove = (e) => {
    if (!drag.current) return
    if (drag.current.brush) { stampBrush(e); return }
    const [x, y] = point(e)
    setMarquee({ x: Math.min(drag.current.x, x), y: Math.min(drag.current.y, y), w: Math.abs(x - drag.current.x), h: Math.abs(y - drag.current.y) })
  }
  const onUp = () => {
    if (!drag.current) return
    const d = drag.current
    drag.current = null
    if (d.brush) { touch(); return }
    const m = marqueeRef.current
    if (!m || m.w < 4 || m.h < 4) { setMarquee(null); return }
    if (tool === 'rect') {
      const R = regions.current
      assign((i) => { const px = i % R.w; const py = (i - px) / R.w; return R.labels[i] > 0 && px >= m.x && px <= m.x + m.w && py >= m.y && py <= m.y + m.h })
      setMarquee(null); touch()
    }
    // crop: keep the box on screen until "Apply crop"
  }

  const applyCrop = async () => {
    const m = marquee
    if (!m) return
    const x0 = Math.round(m.x); const y0 = Math.round(m.y); const w = Math.round(m.w); const h = Math.round(m.h)
    const cut = (src) => { const c = blank(w, h); c.getContext('2d').drawImage(src, x0, y0, w, h, 0, 0, w, h); return c }
    const cropped = cut(imgEl.current)
    const next = new Map()
    masks.current.forEach((c, id) => next.set(id, cut(c)))
    const url = cropped.toDataURL('image/png')
    const img = await loadImage(url)
    imgEl.current = img
    base.current.width = w; base.current.height = h
    base.current.getContext('2d').drawImage(img, 0, 0)
    over.current.width = w; over.current.height = h
    masks.current = next
    regions.current = labelRegions(img, threshold)
    setMarquee(null); marqueeRef.current = null
    imgSkip.current = true // the picture effect would rebuild; keep our masks instead
    setImage(url)
    paint(); refreshPreviews()
    onChange({ image: url, pieces: piecesRef.current.map((p) => ({ ...p, mask: masks.current.get(p.id).toDataURL('image/png') })), v: Date.now() })
  }
  const imgSkip = useRef(false)

  const rerun = (t) => { regions.current = labelRegions(imgEl.current, t); toast('Outlines re-detected') }
  const autoSplit = () => {
    const R = regions.current
    const total = R.sizes.reduce((a, b) => a + b, 0)
    const big = R.sizes.map((n, l) => [l, n]).filter(([l, n]) => l > 0 && n > total * 0.01).sort((a, b) => b[1] - a[1]).slice(0, 12)
    if (!big.length) { toast('No separate areas found. Try a lower line darkness.', 'info'); return }
    const w = R.w; const h = R.h
    const list = []
    masks.current = new Map()
    big.forEach(([lab], i) => {
      const id = i === 0 ? 'body' : newId()
      const c = blank(w, h); const x = c.getContext('2d'); const im = x.createImageData(w, h)
      for (let k = 0; k < w * h; k++) if (R.labels[k] === lab) im.data[k * 4 + 3] = 255
      x.putImageData(im, 0, 0)
      masks.current.set(id, c)
      list.push({ id, name: i === 0 ? 'Main fabric' : `Part ${i + 1}`, mode: 'color', color: '#1f2937', customer: i !== 0 })
    })
    piecesRef.current = list
    setPieces(list); setSel(list[0].id); selRef.current = list[0].id
    touch()
    toast(`Cut into ${list.length} parts. Rename them or merge by painting.`)
  }
  const addPiece = () => {
    const id = newId()
    const w = over.current.width; const h = over.current.height
    masks.current.set(id, blank(w, h))
    const list = [...piecesRef.current, { id, name: `Part ${piecesRef.current.length + 1}`, mode: 'color', color: '#1f2937', customer: true }]
    piecesRef.current = list
    setPieces(list); setSel(id); selRef.current = id
  }
  const removePiece = (id) => {
    masks.current.delete(id)
    const list = piecesRef.current.filter((p) => p.id !== id)
    piecesRef.current = list
    setPieces(list)
    const next = list[0]?.id || null
    setSel(next); selRef.current = next
    touch()
  }
  const patch = (id, v) => { const list = piecesRef.current.map((p) => (p.id === id ? { ...p, ...v } : p)); piecesRef.current = list; setPieces(list); commit(); refreshPreviews() }

  const pick = async (file) => {
    if (!file) return
    try { setImage(await readArtwork(file)); onChange(null); masks.current = new Map(); setPieces([]); piecesRef.current = [] } catch (err) { toast(err.message, 'error') }
  }

  const tools = [
    ['wand', Wand2, 'Click an area'],
    ['brush', Brush, 'Paint'],
    ['eraser', Eraser, 'Rub out'],
    ['rect', Square, 'Box select'],
    ['crop', Crop, 'Crop picture'],
  ]

  return (
    <Panel title="2. Or upload your own picture and cut it into parts">
      {!image ? (
        <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-200 bg-slate-50 text-brand-700 hover:bg-brand-50">
          <Upload size={28} strokeWidth={1.6} />
          <span className="text-sm font-semibold">Upload a {ART_NAMES[art] || art} picture</span>
          <span className="max-w-xs text-center text-xs text-slate-500">Best: a plain light-colour garment with black outlines on a white or transparent background (PNG).</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {tools.map(([id, Icon, label]) => (
                <button key={id} type="button" onClick={() => { setTool(id); setMarquee(null) }} className={cx('inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition', tool === id ? 'bg-brand-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}><Icon size={14} /> {label}</button>
              ))}
              {(tool === 'brush' || tool === 'eraser') && (
                <label className="ml-1 flex items-center gap-2 text-xs text-slate-600">Size <input type="range" min="6" max="70" value={size} onChange={(e) => setSize(Number(e.target.value))} /></label>
              )}
              {tool === 'crop' && marquee && marquee.w > 4 && (
                <Button size="sm" onClick={applyCrop}><Crop size={14} /> Apply crop</Button>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {tool === 'wand' && 'Click an area of the garment to give it to the selected part (the area is found from the outlines).'}
              {tool === 'brush' && 'Paint over the picture to add to the selected part.'}
              {tool === 'eraser' && 'Paint to take areas away from the selected part.'}
              {tool === 'rect' && 'Drag a box: everything inside it (except outlines) goes to the selected part.'}
              {tool === 'crop' && 'Drag a box around the part of the picture to keep, then press Apply crop.'}
            </p>
            <div className="relative mx-auto w-full max-w-md touch-none overflow-hidden rounded-2xl ring-1 ring-slate-200" style={{ background: 'var(--art-bg)' }}>
              <canvas ref={base} className="block w-full" />
              <canvas ref={over} className="absolute inset-0 h-full w-full cursor-crosshair" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} />
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Wand2 size={16} className="shrink-0 text-brand-700" />
              <label className="flex flex-1 items-center gap-2 text-xs text-slate-600">Line darkness kept as outline
                <input type="range" min="10" max="160" value={threshold} className="flex-1" onChange={(e) => setThreshold(Number(e.target.value))} onPointerUp={() => rerun(threshold)} onKeyUp={() => rerun(threshold)} />
              </label>
              <Button size="sm" variant="outline" onClick={autoSplit}><Scissors size={14} /> Cut into parts automatically</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <Upload size={14} /> Replace picture<input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
              </label>
              <Button size="sm" variant="outline" onClick={() => { setImage(''); onChange(null); masks.current = new Map(); setPieces([]); piecesRef.current = [] }}><Trash2 size={14} /> Remove picture</Button>
            </div>
          </div>

          <aside className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Parts of the garment</div>
              <Button size="sm" variant="outline" onClick={addPiece}><Plus size={14} /> Add part</Button>
            </div>
            {pieces.length === 0 && <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No parts yet. Add one, then click or paint the area it covers, or cut the picture automatically.</p>}
            <div className="space-y-2">
              {pieces.map((pc) => (
                <div key={pc.id} onClick={() => setSel(pc.id)} className={cx('cursor-pointer rounded-xl p-3 transition', sel === pc.id ? 'bg-violet-50 ring-2 ring-violet-500' : 'bg-slate-50 hover:bg-slate-100')}>
                  <div className="flex items-center gap-2">
                    <span className="h-4 w-4 shrink-0 rounded" style={{ background: TINTS[Math.max(0, pieces.findIndex((x) => x.id === pc.id)) % TINTS.length] }} />
                    <input value={pc.name} maxLength={30} onChange={(e) => patch(pc.id, { name: e.target.value })} aria-label="Part name" className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-slate-800 outline-none focus:border-slate-300 focus:bg-white" />
                    <button type="button" aria-label="Delete part" title="Delete part" onClick={(e) => { e.stopPropagation(); removePiece(pc.id) }} className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600"><Trash2 size={14} /></button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-0.5">
                    <button type="button" onClick={(e) => { e.stopPropagation(); patch(pc.id, { mode: 'color' }) }} className={cx('flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold', pc.mode !== 'fixed' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500')}><Palette size={12} /> Colourable</button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); patch(pc.id, { mode: 'fixed' }) }} className={cx('flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold', pc.mode === 'fixed' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500')}><Lock size={12} /> Fixed</button>
                  </div>
                  {pc.mode === 'fixed' ? (
                    <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <input type="color" aria-label="Fixed colour" value={pc.color} onChange={(e) => patch(pc.id, { color: e.target.value })} className="h-8 w-10 cursor-pointer rounded-md border border-slate-200 bg-white p-0.5" />
                      <span className="text-xs text-slate-500">Always this colour</span>
                    </div>
                  ) : pc.id === 'body' ? (
                    <p className="mt-2 text-xs text-slate-500">Follows the product colour the customer picks.</p>
                  ) : (
                    <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-slate-600" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={pc.customer !== false} onChange={(e) => patch(pc.id, { customer: e.target.checked })} className="h-4 w-4 accent-violet-600" />
                      Customer chooses this part's colour
                    </label>
                  )}
                </div>
              ))}
            </div>
            {previews.length > 0 && (
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-600">Preview</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {previews.map(([n, src]) => (
                    <div key={n} className="aspect-[4/5] overflow-hidden rounded-lg p-1 ring-1 ring-slate-200" style={{ background: 'var(--art-bg)' }}><img src={src} alt={`${n} preview`} className="h-full w-full object-contain" /></div>
                  ))}
                </div>
              </div>
            )}
            <p className="text-xs text-slate-500">After editing, press <b>Save</b> below. Then switch on “Colour-changing design” in the product so it uses this picture.</p>
          </aside>
        </div>
      )}
    </Panel>
  )
}

/** Canva-style editor: click a part of the garment (or pick it in Layers) and say whether it takes the product colour or stays fixed. */
function DesignEditor({ art, parts, setPart, undo, redo, canUndo, canRedo }) {
  const [sel, setSel] = useState('body')
  const [preview, setPreview] = useState(SWATCHES[2][1])
  const [zoom, setZoom] = useState(1)
  const p = parts[sel]
  const fixed = p?.mode === 'fixed'
  const rainbow = 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)'

  return (
    <Panel title="1. Design the garment" bodyClass="p-0"
      action={(
        <div className="flex items-center gap-1">
          <button type="button" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"><Undo2 size={16} /></button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"><Redo2 size={16} /></button>
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} title="Zoom out" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><ZoomOut size={16} /></button>
          <button type="button" onClick={() => setZoom(1)} title="Fit" className="h-8 min-w-12 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))} title="Zoom in" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><ZoomIn size={16} /></button>
        </div>
      )}>
      <div className="grid lg:grid-cols-[230px_minmax(0,1fr)_290px]">
        {/* Layers */}
        <aside className="border-b border-slate-100 p-3 lg:border-b-0 lg:border-r">
          <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400"><Layers size={13} /> Parts</div>
          <div className="space-y-1.5">
            {Object.entries(PART_LABELS).map(([k, [title]]) => {
              const f = parts[k].mode === 'fixed'
              return (
                <button key={k} type="button" onClick={() => setSel(k)} className={cx('flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition', sel === k ? 'bg-violet-50 ring-2 ring-violet-500' : 'bg-slate-50 hover:bg-slate-100')}>
                  <span className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-black/10" style={{ background: f ? parts[k].color : rainbow }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">{title}</span>
                    <span className={cx('flex items-center gap-1 text-[11px] font-medium', f ? 'text-slate-500' : 'text-emerald-600')}>{f ? <><Lock size={10} /> Fixed colour</> : <><Palette size={10} /> Colourable</>}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-3 flex items-start gap-1.5 px-1 text-[11px] leading-snug text-slate-500"><MousePointerClick size={13} className="mt-0.5 shrink-0" /> Click a part of the garment to select it. Outlines are picked here.</p>
        </aside>

        {/* Canvas */}
        <div className="min-w-0 bg-slate-100/70 p-4">
          <div className="max-h-[520px] overflow-auto rounded-2xl">
            <div className="mx-auto aspect-[4/5] overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-[width]" style={{ width: `${Math.round(360 * zoom)}px`, maxWidth: zoom <= 1 ? '100%' : 'none' }}>
              <ProductArt art={art} color={preview} styleOverride={{ parts }} editable selected={sel} onPick={(k) => k && setSel(k)} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-medium text-slate-500">Preview colour</span>
            {SWATCHES.map(([n, hex]) => (
              <button key={n} type="button" title={n} aria-label={n} onClick={() => setPreview(hex)} className={cx('h-6 w-6 rounded-full ring-1 ring-black/10 transition', preview === hex && 'scale-110 ring-2 ring-violet-500 ring-offset-2')} style={{ background: hex }} />
            ))}
          </div>
        </div>

        {/* Properties */}
        <aside className="border-t border-slate-100 p-4 lg:border-l lg:border-t-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Selected</div>
          <div className="mt-1 text-base font-bold text-slate-900">{PART_LABELS[sel][0]}</div>
          <div className="text-xs text-slate-500">{PART_HELP[sel]}</div>

          <div className="mt-4 text-xs font-semibold text-slate-600">Colour behaviour</div>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button type="button" onClick={() => setPart(sel, { mode: 'color' })} className={cx('flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition', !fixed ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700')}><Palette size={14} /> Colourable</button>
            <button type="button" onClick={() => setPart(sel, { mode: 'fixed' })} className={cx('flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition', fixed ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700')}><Lock size={14} /> Fixed</button>
          </div>
          <p className="mt-2 text-xs leading-snug text-slate-500">{fixed ? 'This part always stays the colour you pick below, whatever colour the customer chooses.' : 'This part takes the colour the customer picks for the product.'}</p>

          {fixed && (
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-600">Fixed colour</div>
              <div className="mt-1.5 flex items-center gap-2">
                <input type="color" aria-label="Fixed colour" value={p.color} onChange={(e) => setPart(sel, { color: e.target.value }, true)} className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5" />
                <HexInput value={p.color} onCommit={(v) => setPart(sel, { color: v }, true)} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {FIXED_PRESETS.map((c) => (
                  <button key={c} type="button" aria-label={c} onClick={() => setPart(sel, { color: c })} className={cx('h-6 w-6 rounded-md ring-1 ring-black/10', p.color.toLowerCase() === c && 'ring-2 ring-violet-500 ring-offset-1')} style={{ background: c }} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold text-slate-600">How it looks in colours</div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {SWATCHES.map(([n, hex]) => (
                <button key={n} type="button" onClick={() => setPreview(hex)} className={cx('aspect-[4/5] overflow-hidden rounded-lg ring-1 transition', preview === hex ? 'ring-2 ring-violet-500' : 'ring-slate-200 hover:ring-slate-300')} title={n}>
                  <ProductArt art={art} color={hex} styleOverride={{ parts }} />
                </button>
              ))}
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-500">Changes are previewed instantly. Press <b>Save</b> at the bottom to publish them to your store.</p>
        </aside>
      </div>
    </Panel>
  )
}

/** A hex colour box you can type into: it applies once the code is complete. */
function HexInput({ value, onCommit }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return (
    <input value={text} maxLength={7} aria-label="Colour code" spellCheck={false}
      onChange={(e) => { const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) { setText(v); if (v.length === 7) onCommit(v) } }}
      onBlur={() => setText(value)}
      className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm uppercase outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" />
  )
}
