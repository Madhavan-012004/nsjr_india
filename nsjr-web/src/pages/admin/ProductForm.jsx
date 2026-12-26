import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, X, ArrowLeft, ArrowUp, Plus, Save } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel } from '../../components/admin.jsx'
import ColorPhotos from '../../components/ColorPhotos.jsx'
import StockEditor from '../../components/StockEditor.jsx'
import ProductArt from '../../components/ProductArt.jsx'
import { Button, Field, Input, Select, Textarea, Toggle, EmptyState, cx } from '../../components/ui.jsx'
import { COLOR_PALETTE, SIZE_SETS, ATTRIBUTE_OPTIONS, ART_TYPES } from '../../data/seed.js'
import { stockKey, gstOn, gstBreakup } from '../../lib/pricing.js'
import { compressImage } from '../../lib/image.js'
import { inr } from '../../lib/format.js'

const blank = (categoryId) => ({
  name: '', sku: '', categoryId, collections: [], subcategory: '', gender: 'Men', art: 'vest',
  shortDesc: '', description: '', features: [], fabric: 'Cotton', material: '', pattern: 'Solid', fit: 'Regular Fit',
  sleeve: '', neck: '', occasion: 'Daily Wear', brand: 'EMERME INDIA', care: 'Machine wash cold, dry in shade',
  mrp: '', price: '', offerPrice: '', costPrice: '', gstRate: '', hsn: '', useDesign: false, colors: [], sizes: [], stock: {}, images: [], colorImages: {},
  featured: false, active: true, rating: 0, reviewCount: 0,
})

export default function ProductForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const { db, categories, saveProduct } = useStore()
  const gstEnabled = gstOn(db.settings)
  const gstMode = db.settings.gst?.priceMode === 'exclusive' ? 'exclusive' : 'inclusive'
  const { toast } = useToast()
  const existing = id ? db.products.find((p) => p.id === id) : null
  const [p, setP] = useState(() => (existing ? { colorImages: {}, ...existing, material: existing.material === existing.fabric ? '' : existing.material || '', offerPrice: existing.offerPrice || '', features: existing.features || [] } : blank(categories[0]?.id)))
  const [errors, setErrors] = useState({})
  const [customColor, setCustomColor] = useState({ name: '', hex: '#3a0f34' })
  const [customSize, setCustomSize] = useState('')
  const [customMaterial, setCustomMaterial] = useState('')
  const colorFileRef = useRef(null)
  const [photoColor, setPhotoColor] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)
  const maxImages = Number(db.settings.inventory.maxImages || 8)

  const set = (k, v) => { setP((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })) }
  const cat = categories.find((c) => c.id === p.categoryId)
  const eff = Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price) ? Number(p.offerPrice) : Number(p.price)
  const disc = Number(p.mrp) > eff && eff > 0 ? Math.round(((p.mrp - eff) / p.mrp) * 100) : 0
  const gstRate = p.gstRate !== '' && p.gstRate != null ? Number(p.gstRate) : Number(db.settings.gst?.rate || 0)
  const split = (v) => gstBreakup(v, gstRate, gstMode)
  const both = (v, fallback) => (gstEnabled && Number(v) > 0 ? `Without GST ${inr(split(v).excl)} · With GST ${inr(split(v).incl)}` : fallback)
  // With GST on, profit is measured on the price without GST, because the tax is not the shop's money
  const profit = gstEnabled ? split(eff).excl - split(p.costPrice || 0).excl : eff - Number(p.costPrice || 0)
  const total = useMemo(() => p.sizes.reduce((a, s) => a + p.colors.reduce((b, c) => b + Number(p.stock[stockKey(s, c.name)] || 0), 0), 0), [p.sizes, p.colors, p.stock])

  if (id && !existing) return <EmptyState title="Product not found" action={<Button onClick={() => nav('/admin/products')}>Back to products</Button>} />

  const toggleSize = (s) => set('sizes', p.sizes.includes(s) ? p.sizes.filter((x) => x !== s) : [...p.sizes, s])
  const toggleColor = (c) => set('colors', p.colors.some((x) => x.name === c.name) ? p.colors.filter((x) => x.name !== c.name) : [...p.colors, c])
  const onFiles = async (files) => {
    const room = maxImages - p.images.length
    if (room <= 0) return toast(`Maximum ${maxImages} images per product`, 'error')
    setUploading(true)
    try {
      const list = await Promise.all([...files].slice(0, room).map((f) => compressImage(f, 1000, 0.8)))
      set('images', [...p.images, ...list])
      if (files.length > room) toast(`Only ${room} more image(s) allowed`, 'info')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const colorPhotos = (name) => p.colorImages?.[name] || []
  const setColorPhotos = (name, list) => setP((x) => ({ ...x, colorImages: { ...x.colorImages, [name]: list } }))
  const onColorFiles = async (name, files) => {
    setPhotoColor(name)
    const current = colorPhotos(name)
    const room = maxImages - current.length
    if (room <= 0) return toast(`Maximum ${maxImages} photos per colour`, 'error')
    setUploading(true)
    try {
      const list = await Promise.all([...files].slice(0, room).map((f) => compressImage(f, 800, 0.78)))
      setColorPhotos(name, [...current, ...list])
      if (files.length > room) toast(`Only ${room} more photo(s) allowed for ${name}`, 'info')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setUploading(false)
      if (colorFileRef.current) colorFileRef.current.value = ''
    }
  }

  const validate = () => {
    const e = {}
    if (!p.name.trim()) e.name = 'Product name is required'
    if (!p.sku.trim()) e.sku = 'SKU is required'
    if (!p.categoryId) e.categoryId = 'Choose a category'
    if (!(Number(p.mrp) > 0)) e.mrp = 'Enter MRP'
    if (!(Number(p.price) > 0)) e.price = 'Enter selling price'
    else if (Number(p.price) > Number(p.mrp)) e.price = 'Selling price cannot be more than MRP'
    if (p.offerPrice && Number(p.offerPrice) >= Number(p.price)) e.offerPrice = 'Offer price must be lower than selling price'
    if (!p.sizes.length) e.sizes = 'Select at least one size'
    if (!p.colors.length) e.colors = 'Select at least one colour'
    setErrors(e)
    return !Object.keys(e).length
  }

  const save = () => {
    if (!validate()) { toast('Please fix the highlighted fields', 'error'); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    // keep only stock for current size/colour combos
    const stock = {}
    p.sizes.forEach((s) => p.colors.forEach((c) => { stock[stockKey(s, c.name)] = Number(p.stock[stockKey(s, c.name)] || 0) }))
    // drop photos of colours that are no longer selected
    const colorImages = Object.fromEntries(p.colors.filter((c) => colorPhotos(c.name).length).map((c) => [c.name, colorPhotos(c.name)]))
    const r = saveProduct({
      ...p, name: p.name.trim(), stock, colorImages, mrp: Number(p.mrp), price: Number(p.price), costPrice: Number(p.costPrice || 0), gstRate: p.gstRate === '' || p.gstRate == null ? '' : Number(p.gstRate),
      offerPrice: Number(p.offerPrice) > 0 ? Number(p.offerPrice) : null, material: p.material.trim(),
      features: p.features.map((f) => f.trim()).filter(Boolean), collections: p.collections.filter((c) => c !== p.categoryId),
    })
    if (!r.ok) { setErrors({ sku: r.error }); return toast(r.error, 'error') }
    toast(existing ? 'Product updated' : 'Product added')
    nav('/admin/products')
  }

  const autoSku = () => set('sku', `EMERME-${(p.categoryId || 'gen').slice(0, 3).toUpperCase()}-${String(Date.now()).slice(-4)}`)

  return (
    <div className="animate-fade-up space-y-4 pb-24">
      <div className="flex items-center gap-2">
        <button onClick={() => nav('/admin/products')} aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white"><ArrowLeft size={20} /></button>
        <h2 className="text-lg font-bold text-slate-900">{existing ? 'Edit Product' : 'Add New Product'}</h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Panel title="Basic Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name" required error={errors.name} className="sm:col-span-2"><Input value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Men's Cotton Rib Vest (Pack of 3)" /></Field>
              <Field label="SKU / Product code" required error={errors.sku}>
                <div className="flex gap-2"><Input value={p.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} placeholder="EMERME-MEN-025" /><Button variant="soft" onClick={autoSku}>Auto</Button></div>
              </Field>
              <Field label="Gender"><Select value={p.gender} onChange={(e) => set('gender', e.target.value)}>{ATTRIBUTE_OPTIONS.gender.map((g) => <option key={g}>{g}</option>)}</Select></Field>
              <Field label="Category" required error={errors.categoryId}>
                <Select value={p.categoryId} onChange={(e) => { set('categoryId', e.target.value); set('subcategory', '') }}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
              </Field>
              <Field label="Subcategory">
                <Select value={p.subcategory} onChange={(e) => set('subcategory', e.target.value)}>
                  <option value="">— None —</option>{(cat?.subcategories || []).map((s) => <option key={s}>{s}</option>)}
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Also show in</span>
                <div className="flex flex-wrap gap-2">
                  {categories.filter((c) => c.id !== p.categoryId).map((c) => (
                    <Chip key={c.id} on={p.collections.includes(c.id)} onClick={() => set('collections', p.collections.includes(c.id) ? p.collections.filter((x) => x !== c.id) : [...p.collections, c.id])}>{c.name}</Chip>
                  ))}
                </div>
              </div>
              <Field label="Short description" className="sm:col-span-2"><Input value={p.shortDesc} onChange={(e) => set('shortDesc', e.target.value)} maxLength={160} /></Field>
              <Field label="Full description" className="sm:col-span-2"><Textarea rows={4} value={p.description} onChange={(e) => set('description', e.target.value)} /></Field>
              <Field label="Features (one per line)" className="sm:col-span-2"><Textarea rows={3} value={p.features.join('\n')} onChange={(e) => set('features', e.target.value.split('\n'))} /></Field>
            </div>
          </Panel>

          <Panel title="Product Attributes">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {[['pattern', 'Pattern'], ['fit', 'Fit type'], ['sleeve', 'Sleeve type'], ['neck', 'Neck type'], ['occasion', 'Occasion']].map(([k, l]) => (
                <Field key={k} label={l}>
                  <Select value={p[k]} onChange={(e) => set(k, e.target.value)}><option value="">—</option>{ATTRIBUTE_OPTIONS[k].map((o) => <option key={o}>{o}</option>)}</Select>
                </Field>
              ))}
              <Field label="Material details"><Input value={p.material} onChange={(e) => set('material', e.target.value)} placeholder="e.g. 100% Cotton" /></Field>
              <Field label="Brand"><Input value={p.brand} onChange={(e) => set('brand', e.target.value)} /></Field>
              <Field label="Care instructions" className="col-span-2 lg:col-span-1"><Input value={p.care} onChange={(e) => set('care', e.target.value)} /></Field>
            </div>
          </Panel>

          <Panel title="Pricing">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Field label={`Cost price (₹)${gstEnabled ? (gstMode === 'inclusive' ? ' – with GST' : ' – without GST') : ''}`} hint={both(p.costPrice, 'Visible only to admin')}><Input type="number" inputMode="decimal" min="0" value={p.costPrice} onChange={(e) => set('costPrice', e.target.value)} /></Field>
              <Field label={`MRP (₹)${gstEnabled ? (gstMode === 'inclusive' ? ' – with GST' : ' – without GST') : ''}`} required error={errors.mrp} hint={both(p.mrp)}><Input type="number" inputMode="decimal" min="0" value={p.mrp} onChange={(e) => set('mrp', e.target.value)} /></Field>
              <Field label={`Selling price (₹)${gstEnabled ? (gstMode === 'inclusive' ? ' – with GST' : ' – without GST') : ''}`} required error={errors.price} hint={both(p.price)}><Input type="number" inputMode="decimal" min="0" value={p.price} onChange={(e) => set('price', e.target.value)} /></Field>
              <Field label="Offer price (₹)" error={errors.offerPrice} hint={both(p.offerPrice, 'Optional, temporary')}><Input type="number" inputMode="decimal" min="0" value={p.offerPrice} onChange={(e) => set('offerPrice', e.target.value)} /></Field>
              {gstEnabled && (
                <>
                  <Field label="GST rate (%)" hint={`Leave empty to use the default ${db.settings.gst.rate}%`}><Input type="number" inputMode="decimal" min="0" max="100" step="0.5" placeholder={String(db.settings.gst.rate)} value={p.gstRate} onChange={(e) => set('gstRate', e.target.value)} /></Field>
                  <Field label="HSN code" hint="Optional, shown on invoice"><Input value={p.hsn || ''} onChange={(e) => set('hsn', e.target.value)} /></Field>
                </>
              )}
            </div>
            <div className={cx('mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 text-center text-sm', gstEnabled ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3')}>
              <div><div className="text-xs text-slate-500">Customer pays</div><div className="font-bold text-slate-900">{eff ? inr(gstEnabled ? split(eff).incl : eff) : '—'}</div></div>
              {gstEnabled && <div><div className="text-xs text-slate-500">GST ({gstRate}%)</div><div className="font-bold text-slate-900">{eff ? inr(split(eff).tax) : '—'}</div></div>}
              <div><div className="text-xs text-slate-500">Discount</div><div className="font-bold text-emerald-600">{disc}%</div></div>
              <div><div className="text-xs text-slate-500">Profit / unit{gstEnabled ? ' (excl. GST)' : ''}</div><div className={cx('font-bold', profit >= 0 ? 'text-slate-900' : 'text-rose-600')}>{eff ? inr(profit) : '—'}</div></div>
            </div>
          </Panel>

          <Panel title="Sizes, Material & Colours">
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className={cx('text-sm font-medium', errors.sizes ? 'text-rose-600' : 'text-slate-700')}>Sizes {errors.sizes && `– ${errors.sizes}`}</span>
                  <div className="flex gap-1">
                    {Object.keys(SIZE_SETS).map((k) => <button key={k} type="button" onClick={() => set('sizes', SIZE_SETS[k])} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-brand-50">{k}</button>)}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[...new Set([...Object.values(SIZE_SETS).flat(), ...p.sizes])].map((s) => <Chip key={s} on={p.sizes.includes(s)} onClick={() => toggleSize(s)}>{s}</Chip>)}
                </div>
                <form className="mt-2 flex max-w-xs gap-2" onSubmit={(e) => { e.preventDefault(); const v = customSize.trim(); if (v && !p.sizes.includes(v)) set('sizes', [...p.sizes, v]); setCustomSize('') }}>
                  <Input value={customSize} onChange={(e) => setCustomSize(e.target.value)} placeholder="Custom size e.g. 40" className="h-9 py-1!" />
                  <Button type="submit" size="sm" variant="soft"><Plus size={16} /></Button>
                </form>
              </div>
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">Material</div>
                <div className="flex flex-wrap gap-2">
                  {[...new Set([...ATTRIBUTE_OPTIONS.fabric, p.fabric].filter(Boolean))].map((m) => <Chip key={m} on={p.fabric === m} aria-pressed={p.fabric === m} onClick={() => set('fabric', p.fabric === m ? '' : m)}>{m}</Chip>)}
                </div>
                <form className="mt-2 flex max-w-xs gap-2" onSubmit={(e) => { e.preventDefault(); const v = customMaterial.trim(); if (v) set('fabric', v); setCustomMaterial('') }}>
                  <Input value={customMaterial} onChange={(e) => setCustomMaterial(e.target.value)} placeholder="Other material" className="h-9 py-1!" />
                  <Button type="submit" size="sm" variant="soft" aria-label="Add material"><Plus size={16} /></Button>
                </form>
              </div>
              <div>
                <div className={cx('mb-2 text-sm font-medium', errors.colors ? 'text-rose-600' : 'text-slate-700')}>Colours {errors.colors && `– ${errors.colors}`}</div>
                <div className="flex flex-wrap gap-2">
                  {[...COLOR_PALETTE, ...p.colors.filter((c) => !COLOR_PALETTE.some((x) => x.name === c.name))].map((c) => {
                    const on = p.colors.some((x) => x.name === c.name)
                    return (
                      <button key={c.name} type="button" onClick={() => toggleColor(c)} className={cx('flex h-9 items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm', on ? 'border-brand-700 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 text-slate-600')}>
                        <span className="h-6 w-6 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}
                      </button>
                    )
                  })}
                </div>
                <form className="mt-2 flex max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); const n = customColor.name.trim(); if (!n) return; if (!p.colors.some((x) => x.name.toLowerCase() === n.toLowerCase())) set('colors', [...p.colors, { name: n, hex: customColor.hex }]); setCustomColor({ name: '', hex: customColor.hex }) }}>
                  <input type="color" aria-label="Pick colour" value={customColor.hex} onChange={(e) => setCustomColor({ ...customColor, hex: e.target.value })} className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-slate-200" />
                  <Input value={customColor.name} onChange={(e) => setCustomColor({ ...customColor, name: e.target.value })} placeholder="Custom colour name" className="h-9 py-1!" />
                  <Button type="submit" size="sm" variant="soft"><Plus size={16} /></Button>
                </form>
              </div>
              <div>
                <div className="text-sm font-medium text-slate-700">Photos for each colour</div>
                <p className="mb-2 text-xs text-slate-500">When a customer picks a colour, these photos are shown. A colour without photos shows the general product images.</p>
                <ColorPhotos colors={p.colors} photos={p.colorImages || {}} max={maxImages} busy={uploading ? photoColor : ''}
                  onPick={(name) => { setPhotoColor(name); colorFileRef.current.click() }} onDrop={onColorFiles} onChange={setColorPhotos} />
                <input ref={colorFileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onColorFiles(photoColor, e.target.files)} />
              </div>
            </div>
          </Panel>

          <Panel title={`Stock (${total} pieces in total)`}>
            <StockEditor sizes={p.sizes} colors={p.colors} stock={p.stock} low={db.settings.inventory.lowStock}
              onChange={(changes) => setP((x) => ({ ...x, stock: { ...x.stock, ...changes } }))} />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={`Images (${p.images.length}/${maxImages})`}>
            <div className="grid grid-cols-3 gap-2">
              {p.images.map((img, i) => (
                <div key={i} className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-slate-100">
                  <img src={img} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand-800 px-1.5 py-0.5 text-[10px] font-bold text-white">Main</span>}
                  <div className="absolute inset-x-1 bottom-1 flex justify-between">
                    {i > 0 ? <button type="button" aria-label="Make main image" onClick={() => set('images', [img, ...p.images.filter((_, j) => j !== i)])} className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow"><ArrowUp size={14} /></button> : <span />}
                    <button type="button" aria-label="Remove image" onClick={() => set('images', p.images.filter((_, j) => j !== i))} className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-rose-600 shadow"><X size={14} /></button>
                  </div>
                </div>
              ))}
              {p.images.length < maxImages && (
                <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-200 text-xs font-medium text-brand-700 hover:bg-brand-50">
                  <ImagePlus size={22} />{uploading ? 'Uploading…' : 'Add'}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
            <p className="mt-2 text-xs text-slate-500">Main, front, back, side and close-up views. Images are resized automatically. Use portrait (4:5) photos for best results.</p>
            {!p.images.length && (
              <div className="mt-3">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Placeholder illustration (until photos are uploaded)</span>
                <div className="grid grid-cols-6 gap-1.5">
                  {ART_TYPES.map((a) => (
                    <button key={a} type="button" aria-label={a} onClick={() => set('art', a)} className={cx('aspect-square overflow-hidden rounded-lg ring-2', p.art === a ? 'ring-brand-600' : 'ring-transparent')}>
                      <ProductArt art={a} color={p.colors[0]?.hex || '#3a0f34'} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Panel>
          <Panel title="Visibility">
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between"><span><b className="block text-slate-800">Active</b><span className="text-xs text-slate-500">Show this product in the store</span></span><Toggle checked={p.active} onChange={(v) => set('active', v)} label="Active" /></label>
              <label className="flex items-center justify-between"><span><b className="block text-slate-800">Colour-changing design</b><span className="text-xs text-slate-500">Show the design set in Image Customizer ({p.art}) in each colour, instead of general photos. Colour photos you upload still win.</span></span><Toggle checked={!!p.useDesign} onChange={(v) => set('useDesign', v)} label="Colour-changing design" /></label>
              <label className="flex items-center justify-between"><span><b className="block text-slate-800">Featured</b><span className="text-xs text-slate-500">Show on the homepage</span></span><Toggle checked={p.featured} onChange={(v) => set('featured', v)} label="Featured" /></label>
            </div>
          </Panel>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-7xl justify-end gap-2">
          <Button variant="outline" onClick={() => nav('/admin/products')}>Cancel</Button>
          <Button onClick={save} className="min-w-36"><Save size={18} /> {existing ? 'Save Changes' : 'Add Product'}</Button>
        </div>
      </div>
    </div>
  )
}

const Chip = ({ on, children, ...p }) => (
  <button type="button" className={cx('h-9 min-w-11 rounded-full border px-3 text-sm transition', on ? 'border-brand-700 bg-brand-800 font-semibold text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300')} {...p}>{children}</button>
)
