import { useEffect, useRef, useState } from 'react'
import { Upload, Trash2, Wand2, Brush, Eraser, Save, RotateCcw } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel } from '../../components/admin.jsx'
import ProductArt from '../../components/ProductArt.jsx'
import { Button, Toggle, cx } from '../../components/ui.jsx'
import { ART_TYPES } from '../../data/seed.js'
import { DEFAULT_PARTS, PART_LABELS, buildAutoMask, loadImage, readArtwork, recolor } from '../../lib/recolor.js'

const ART_NAMES = { vest: 'Vest (Bunion)', briefs: 'Briefs', trunks: 'Trunks', bra: 'Bra', tshirt: 'T-Shirt', shorts: 'Shorts', pants: 'Pants', frock: 'Frock' }
const DESIGNS = [...new Set([...ART_TYPES, 'trunks'])]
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

  const setPart = (k, patch) => { setParts((p) => ({ ...p, [k]: { ...p[k], ...patch } })); setDirty(true) }
  const save = () => {
    saveSettings('artStyles', { [art]: { parts, custom } })
    setDirty(false)
    toast(`${ART_NAMES[art] || art} design saved`)
  }
  const reset = () => { setParts({ ...DEFAULT_PARTS }); setCustom(null); setDirty(true) }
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="1. Built-in design: what changes colour?">
          <div className="space-y-3">
            {Object.entries(PART_LABELS).map(([k, [title, hint]]) => {
              const fixed = parts[k].mode === 'fixed'
              return (
                <div key={k} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800">{title}</div>
                    <div className="text-xs text-slate-500">{hint}</div>
                    <div className="mt-1 text-xs font-medium text-brand-800">{fixed ? 'Stays this colour' : 'Changes with the product colour'}</div>
                  </div>
                  {fixed && <input type="color" aria-label={`${title} fixed colour`} value={parts[k].color} onChange={(e) => setPart(k, { color: e.target.value })} className="h-9 w-9 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5" />}
                  <Toggle checked={!fixed} onChange={(v) => setPart(k, { mode: v ? 'color' : 'fixed' })} label={`${title} changes colour`} />
                </div>
              )
            })}
            <p className="text-xs text-slate-500">Switch on = changes with the colour. Switch off = stays fixed (pick the colour). Lines are black by default.</p>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {SWATCHES.map(([n, hex]) => (
              <div key={n} className="text-center">
                <div className="aspect-[4/5] overflow-hidden rounded-xl ring-1 ring-slate-200"><ProductArt art={art} color={hex} styleOverride={{ parts }} /></div>
                <div className="mt-1 text-[11px] text-slate-500">{n}</div>
              </div>
            ))}
          </div>
        </Panel>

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

/** Upload your own picture and paint which areas change colour. */
function ArtworkEditor({ art, custom, onChange, draft }) {
  const { toast } = useToast()
  const base = useRef(null)
  const over = useRef(null)
  const maskCv = useRef(null)
  const imgEl = useRef(null)
  const drawing = useRef(false)
  const [image, setImage] = useState(custom?.image || '')
  const [threshold, setThreshold] = useState(70)
  const [tool, setTool] = useState('recolor')
  const [size, setSize] = useState(24)
  const [previews, setPreviews] = useState([])
  const [ready, setReady] = useState(false)

  // (Re)build the editor whenever the picture changes
  useEffect(() => {
    let live = true
    if (!image) { setReady(false); setPreviews([]); return undefined }
    loadImage(image).then((img) => {
      if (!live) return
      imgEl.current = img
      const c = base.current
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      c.getContext('2d').drawImage(img, 0, 0)
      over.current.width = img.naturalWidth
      over.current.height = img.naturalHeight
      if (custom?.mask && custom.image === image) {
        loadImage(custom.mask).then((m) => {
          if (!live) return
          const mc = document.createElement('canvas')
          mc.width = img.naturalWidth; mc.height = img.naturalHeight
          mc.getContext('2d').drawImage(m, 0, 0)
          maskCv.current = mc
          setReady(true); paintOverlay(); refreshPreviews()
        })
      } else {
        maskCv.current = buildAutoMask(img, threshold)
        setReady(true); paintOverlay(); refreshPreviews()
        commit() // a freshly uploaded picture is part of the draft straight away
      }
    }, () => toast('Could not open that image', 'error'))
    return () => { live = false }
  }, [image]) // eslint-disable-line react-hooks/exhaustive-deps

  function paintOverlay() {
    const o = over.current
    if (!o || !maskCv.current) return
    const x = o.getContext('2d')
    x.clearRect(0, 0, o.width, o.height)
    x.globalCompositeOperation = 'source-over'
    x.drawImage(maskCv.current, 0, 0)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = 'rgba(236,72,153,.5)'
    x.fillRect(0, 0, o.width, o.height)
    x.globalCompositeOperation = 'source-over'
  }

  // Draft that gets saved: image + the current mask
  const commit = () => {
    if (!maskCv.current) return
    onChange({ image, mask: maskCv.current.toDataURL('image/png'), v: Date.now() })
  }
  async function refreshPreviews() {
    if (!maskCv.current) return
    const mask = maskCv.current.toDataURL('image/png')
    const key = `draft${Date.now()}`
    const out = await Promise.all(SWATCHES.slice(0, 4).map(async ([n, hex]) => [n, await recolor(image, mask, hex, key)]))
    setPreviews(out)
  }

  const rerun = (t) => { maskCv.current = buildAutoMask(imgEl.current, t); paintOverlay(); refreshPreviews(); commit() }
  const point = (e) => {
    const r = over.current.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * over.current.width, ((e.clientY - r.top) / r.height) * over.current.height]
  }
  const stroke = (e) => {
    const [x, y] = point(e)
    const k = over.current.width / over.current.getBoundingClientRect().width
    const c = maskCv.current.getContext('2d')
    c.globalCompositeOperation = tool === 'recolor' ? 'source-over' : 'destination-out'
    c.fillStyle = '#000'
    c.beginPath(); c.arc(x, y, (size * k) / 2, 0, Math.PI * 2); c.fill()
    c.globalCompositeOperation = 'source-over'
    paintOverlay()
  }

  const pick = async (file) => {
    if (!file) return
    try { setImage(await readArtwork(file)); onChange(null) } catch (err) { toast(err.message, 'error') }
  }

  return (
    <Panel title="2. Or upload your own picture">
      {!image ? (
        <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-200 bg-slate-50 text-brand-700 hover:bg-brand-50">
          <Upload size={28} strokeWidth={1.6} />
          <span className="text-sm font-semibold">Upload a {ART_NAMES[art] || art} picture</span>
          <span className="max-w-xs text-center text-xs text-slate-500">Best: a plain light-colour garment with black outlines on a white or transparent background (PNG).</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      ) : (
        <div className="space-y-3">
          <div className="relative mx-auto w-full max-w-sm touch-none overflow-hidden rounded-2xl ring-1 ring-slate-200" style={{ background: 'var(--art-bg)' }}>
            <canvas ref={base} className="block w-full" />
            <canvas ref={over} className="absolute inset-0 h-full w-full cursor-crosshair"
              onPointerDown={(e) => { if (!ready) return; drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); stroke(e) }}
              onPointerMove={(e) => drawing.current && stroke(e)}
              onPointerUp={() => { if (!drawing.current) return; drawing.current = false; refreshPreviews(); commit() }} />
          </div>
          <p className="text-center text-xs text-slate-500"><span className="font-semibold text-pink-600">Pink</span> = changes colour · uncovered = stays as in your picture (lines stay black)</p>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant={tool === 'recolor' ? 'primary' : 'outline'} onClick={() => setTool('recolor')}><Brush size={14} /> Colour changes here</Button>
            <Button size="sm" variant={tool === 'keep' ? 'primary' : 'outline'} onClick={() => setTool('keep')}><Eraser size={14} /> Keep fixed here</Button>
            <label className="flex items-center gap-2 text-xs text-slate-600">Brush
              <input type="range" min="6" max="70" value={size} onChange={(e) => setSize(Number(e.target.value))} />
            </label>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <Wand2 size={16} className="shrink-0 text-brand-700" />
            <label className="flex flex-1 items-center gap-2 text-xs text-slate-600">Line darkness kept fixed
              <input type="range" min="10" max="160" value={threshold} className="flex-1" onChange={(e) => setThreshold(Number(e.target.value))} onPointerUp={() => rerun(threshold)} onKeyUp={() => rerun(threshold)} />
            </label>
            <Button size="sm" variant="outline" onClick={() => rerun(threshold)}>Auto-detect</Button>
          </div>

          {previews.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {previews.map(([n, src]) => (
                <div key={n} className="text-center">
                  <div className="aspect-[4/5] overflow-hidden rounded-xl p-1 ring-1 ring-slate-200" style={{ background: 'var(--art-bg)' }}><img src={src} alt={`${n} preview`} className="h-full w-full object-contain" /></div>
                  <div className="mt-1 text-[11px] text-slate-500">{n}</div>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Upload size={14} /> Replace picture<input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            <Button size="sm" variant="outline" onClick={() => { setImage(''); onChange(null) }}><Trash2 size={14} /> Remove picture</Button>
          </div>
          <p className="text-xs text-slate-500">After editing, press <b>Save</b> below. Then switch on “Colour-changing design” in the product so it uses this picture.</p>
        </div>
      )}
    </Panel>
  )
}
