import { useT } from '../../lib/i18n.jsx'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Heart, Share2, ShoppingBag, Ruler, Truck, RotateCcw, ShieldCheck, ChevronDown, PackageX, Star, Zap } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { useWishlistToggle } from '../../lib/useWishlistToggle.js'
import { ProductImage } from '../../components/ProductArt.jsx'
import ProductCard from '../../components/ProductCard.jsx'
import { Button, Price, Rating, Sheet, EmptyState, Input, Textarea, QtyStepper, SectionTitle, cx } from '../../components/ui.jsx'
import { effPrice, variantStock, totalStock, colorStock, gstRateOf } from '../../lib/pricing.js'
import { fmtDate } from '../../lib/format.js'
import { customerPieces } from '../../lib/recolor.js'

// Colours a customer can give a part of the garment
const PART_PALETTE = ['#111827', '#ffffff', '#6b7280', '#dc2626', '#ec4899', '#eab308', '#16a34a', '#2563eb', '#1e3a8a', '#7c3aed', '#f97316', '#0f766e']

const SIZE_CHART = [
  ['XS', '34', '27', '26'], ['S', '36', '29', '27'], ['M', '38', '31', '28'], ['L', '40', '33', '29'],
  ['XL', '42', '35', '30'], ['XXL', '44', '37', '31'], ['XXXL', '46', '39', '32'],
]

export default function ProductDetails() {
  const tr = useT()
  const { id } = useParams()
  const nav = useNavigate()
  const { db, visibleProducts, session, cartCount, addToCart } = useStore()
  const wishlist = useWishlistToggle()
  const [params] = useSearchParams()
  const { toast } = useToast()
  const product = db.products.find((p) => p.id === id && p.active)

  const firstColor = product?.colors.find((c) => colorStock(product, c.name) > 0) || product?.colors[0]
  const [color, setColor] = useState(product?.colors.some((c) => c.name === params.get('color')) ? params.get('color') : firstColor?.name)
  const [size, setSize] = useState(product?.sizes.includes(params.get('size')) ? params.get('size') : product?.sizes.length === 1 ? product.sizes[0] : '')
  const [qty, setQty] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const [chart, setChart] = useState(false)
  const [slide, setSlide] = useState(0)
  const [partColors, setPartColors] = useState({})
  const sizeRef = useRef(null)

  const similar = useMemo(
    () => (product ? visibleProducts.filter((p) => p.id !== product.id && p.categoryId === product.categoryId).slice(0, 8) : []),
    [visibleProducts, product],
  )

  if (!product) {
    return <EmptyState icon={PackageX} title={tr('Product not available')} text="It may have been removed or is out of stock." action={<Button as={Link} to="/">{tr('Go to Home')}</Button>} />
  }

  const colorObj = product.colors.find((c) => c.name === color) || product.colors[0]
  const avail = size ? variantStock(product, size, color) : colorStock(product, color)
  const out = totalStock(product) <= 0
  const wished = session.wishlist.includes(product.id)
  const low = db.settings.inventory.lowStock
  // Photos of the chosen colour; if that colour has none, the general product photos
  const colorPhotos = product.colorImages?.[colorObj.name]
  const images = colorPhotos?.length ? colorPhotos : product.images?.length && !product.useDesign ? product.images : [null]

  // Parts of a colour-changing design that the admin lets customers colour themselves
  const design = product.useDesign ? db.settings.artStyles?.[product.art]?.custom : null
  const parts = design ? customerPieces(design) : []
  const chosen = Object.fromEntries(Object.entries(partColors).filter(([k, v]) => v && parts.some((p) => p.id === k)))

  const add = (buyNow) => {
    if (!size) {
      setSizeError(true)
      sizeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      toast('Please select a size', 'error')
      return
    }
    const r = addToCart(product.id, size, color, qty, chosen)
    if (r.needLogin) {
      toast(r.error, 'info')
      return nav(`/login?next=${encodeURIComponent(`/product/${product.id}?${new URLSearchParams({ size, color })}`)}`)
    }
    if (!r.ok) return toast(r.error, 'error')
    if (buyNow) nav('/cart')
    else toast('Added to cart')
  }

  const share = async () => {
    const data = { title: product.name, text: `Check out ${product.name} at EMERME INDIA`, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else { await navigator.clipboard.writeText(data.url); toast('Link copied', 'info') }
    } catch { /* cancelled */ }
  }

  return (
    <div className="animate-fade-up -mx-4 md:mx-0 md:pt-6">
      <div className="md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10">
        {/* Gallery */}
        <div className="relative md:sticky md:top-20 md:self-start">
          {/* keyed by colour, so a new colour starts from its first photo */}
          <div key={colorObj.name} className="animate-fade-up no-scrollbar snap-x-mandatory flex overflow-x-auto md:rounded-3xl"
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {images.map((img, i) => (
              <div key={i} className="aspect-[4/5] w-full shrink-0 snap-center bg-brand-50">
                <ProductImage product={product} image={img || undefined} colorName={colorObj.name} color={colorObj.hex} partColors={chosen} alt={`${product.name} – image ${i + 1}`} />
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((_, i) => <span key={i} className={cx('h-1.5 rounded-full transition-all', i === slide ? 'w-5 bg-brand-800' : 'w-1.5 bg-white/80')} />)}
            </div>
          )}
          {/* floating mobile actions */}
          <div className="absolute inset-x-0 top-0 flex justify-between p-3 md:hidden">
            <RoundBtn label={tr('Go back')} onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}><ArrowLeft size={20} /></RoundBtn>
            <div className="flex gap-2">
              <RoundBtn label={tr('Share')} onClick={share}><Share2 size={18} /></RoundBtn>
              <RoundBtn label={tr('Cart')} onClick={() => nav('/cart')}>
                <ShoppingBag size={18} />
                {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
              </RoundBtn>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="px-4 pt-4 md:px-0 md:pt-0">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">{product.brand}</div>
          <div className="mt-1 flex items-start justify-between gap-3">
            <h1 className="font-display text-2xl font-bold leading-snug text-brand-900 md:text-4xl">{product.name}</h1>
            <button aria-label={tr('Wishlist')} onClick={() => wishlist(product.id)}
              className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 md:flex">
              <Heart size={20} className={wished ? 'fill-rose-500 text-rose-500' : ''} />
            </button>
          </div>
          {product.reviewCount > 0 && <Rating value={product.rating} count={`${product.reviewCount} ratings`} className="mt-2" />}
          <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
            <Price price={effPrice(product)} mrp={product.mrp} size="lg" />
            {db.settings.gst?.enabled && (
              <p className="mt-1 text-xs text-slate-500">
                {db.settings.gst.priceMode === 'exclusive' ? `${tr('Plus GST')} (${gstRateOf(product, db.settings)}%)` : tr('Inclusive of all taxes')}
              </p>
            )}
            {product.offerPrice && <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-gold-300/40 px-2 py-1 text-xs font-semibold text-gold-600"><Zap size={13} /> Limited period offer price</p>}
          </div>

          {product.fabric && (
            <div className="mt-5 text-sm">
              <span className="font-semibold text-slate-900">{tr('Material: ')}</span>
              <span className="text-slate-600">{product.fabric}{product.material && product.material !== product.fabric ? ` · ${product.material}` : ''}</span>
            </div>
          )}

          {/* Colours */}
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-slate-900">{tr('Colour: ')}<span className="font-normal text-slate-600">{color}</span></h3>
            <div className="mt-2.5 flex flex-wrap gap-3">
              {product.colors.map((c) => {
                const none = colorStock(product, c.name) <= 0
                return (
                  <button key={c.name} type="button" aria-label={c.name} title={none ? `${c.name} – out of stock` : c.name}
                    onClick={() => { setColor(c.name); setSlide(0); setQty(1); if (size && variantStock(product, size, c.name) <= 0) setSize('') }}
                    className={cx('relative h-11 w-11 rounded-full border-2 p-0.5 transition', color === c.name ? 'border-brand-700' : 'border-transparent', none && 'opacity-40')}>
                    <span className="block h-full w-full rounded-full border border-black/10" style={{ background: c.hex }} />
                    {none && <span className="absolute left-1/2 top-1/2 h-0.5 w-9 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-slate-500" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Colour each part (only for designs the store has cut into parts) */}
          {parts.length > 0 && (
            <div className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Make it yours: colour each part</h3>
                {Object.keys(chosen).length > 0 && <button type="button" onClick={() => setPartColors({})} className="text-xs font-semibold text-brand-600">Reset</button>}
              </div>
              <div className="mt-3 space-y-3">
                {parts.map((pc) => (
                  <div key={pc.id}>
                    <div className="text-xs font-medium text-slate-600">{pc.name}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <button type="button" title="Same as the product colour" aria-label={`${pc.name}: same as product colour`} onClick={() => setPartColors((x) => ({ ...x, [pc.id]: '' }))}
                        className={cx('h-8 rounded-full border px-2.5 text-[11px] font-semibold transition', !chosen[pc.id] ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-500')}>Match</button>
                      {PART_PALETTE.map((hex) => (
                        <button key={hex} type="button" aria-label={`${pc.name} ${hex}`} onClick={() => setPartColors((x) => ({ ...x, [pc.id]: hex }))}
                          className={cx('h-8 w-8 rounded-full border-2 p-0.5 transition', chosen[pc.id] === hex ? 'border-brand-700' : 'border-transparent')}>
                          <span className="block h-full w-full rounded-full border border-black/10" style={{ background: hex }} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div className="mt-5" ref={sizeRef}>
            <div className="flex items-center justify-between">
              <h3 className={cx('text-sm font-semibold', sizeError ? 'text-rose-600' : 'text-slate-900')}>{sizeError ? 'Please select a size' : 'Select Size'}</h3>
              {product.sizes.length > 1 && (
                <button type="button" onClick={() => setChart(true)} className="flex items-center gap-1 text-sm font-semibold text-brand-600"><Ruler size={15} /> Size chart</button>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const st = variantStock(product, s, color)
                return (
                  <button key={s} type="button" disabled={st <= 0} onClick={() => { setSize(s); setSizeError(false); setQty(1) }}
                    className={cx('relative h-11 min-w-12 rounded-xl border px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:border-dashed disabled:text-slate-300',
                      size === s ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-brand-400')}>
                    {s}
                    {st > 0 && st <= 3 && <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-amber-100 px-1 text-[9px] font-bold text-amber-800">{st} left</span>}
                  </button>
                )
              })}
            </div>
            {!out && avail > 0 && avail <= low && <p className="mt-4 text-sm font-medium text-amber-700">Hurry! Only {avail} left in stock</p>}
            {out && <p className="mt-4 text-sm font-semibold text-rose-600">{tr('This product is currently out of stock')}</p>}
          </div>

          {size && avail > 0 && (
            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-900">{tr('Quantity')}</span>
              <QtyStepper value={qty} onChange={setQty} max={Math.min(avail, 10)} />
            </div>
          )}

          {/* Desktop buttons */}
          <div className="mt-6 hidden gap-3 md:flex">
            <Button size="lg" variant="outline" className="flex-1" disabled={out} onClick={() => add(false)}><ShoppingBag size={18} /> Add to Cart</Button>
            <Button size="lg" className="flex-1" disabled={out} onClick={() => add(true)}>{tr('Buy Now')}</Button>
          </div>

          <DeliveryCheck settings={db.settings} />

          <div className="mt-5 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200/70">
            <Accordion title={tr('Product Details')} defaultOpen>
              <p className="text-sm leading-6 text-slate-600">{product.description}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {[['Material', product.fabric], ['Material details', product.material !== product.fabric && product.material], ['Pattern', product.pattern], ['Fit', product.fit], ['Sleeve', product.sleeve], ['Neck', product.neck], ['Occasion', product.occasion], ['SKU', product.sku]]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium text-slate-800">{v}</dd></div>
                  ))}
              </dl>
            </Accordion>
            {product.features?.length > 0 && (
              <Accordion title={tr('Features')}>
                <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">{product.features.map((f) => <li key={f}>{f}</li>)}</ul>
              </Accordion>
            )}
            <Accordion title={tr('Care Instructions')}><p className="text-sm text-slate-600">{product.care}</p></Accordion>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-slate-600">
            <span className="flex flex-col items-center gap-1 rounded-xl bg-white p-3 ring-1 ring-slate-200/70"><RotateCcw size={18} className="text-brand-600" />{db.settings.shipping.returnDays}-day returns</span>
            <span className="flex flex-col items-center gap-1 rounded-xl bg-white p-3 ring-1 ring-slate-200/70"><Truck size={18} className="text-brand-600" />Free above ₹{db.settings.shipping.freeAbove}</span>
            <span className="flex flex-col items-center gap-1 rounded-xl bg-white p-3 ring-1 ring-slate-200/70"><ShieldCheck size={18} className="text-brand-600" />{tr('Secure payment')}</span>
          </div>

          <Reviews product={product} />
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-10 px-4 md:px-0">
          <SectionTitle title={tr('You may also like')} />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:px-0">
            {similar.map((p) => <ProductCard key={p.id} product={p} className="w-[44%] shrink-0 md:w-auto" />)}
          </div>
        </section>
      )}

      {/* Mobile sticky action bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white backdrop-blur md:hidden">
        <div className="flex gap-2 p-3">
          <button aria-label={tr('Wishlist')} onClick={() => wishlist(product.id)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200">
            <Heart size={20} className={wished ? 'fill-rose-500 text-rose-500' : 'text-slate-700'} />
          </button>
          <Button size="lg" variant="outline" className="flex-1" disabled={out} onClick={() => add(false)}>{tr('Add to Cart')}</Button>
          <Button size="lg" className="flex-1" disabled={out} onClick={() => add(true)}>{tr('Buy Now')}</Button>
        </div>
      </div>
      <div className="h-20 md:hidden" />

      <Sheet open={chart} onClose={() => setChart(false)} title={tr('Size Chart (inches)')}>
        <table className="w-full text-center text-sm">
          <thead><tr className="bg-brand-50 text-brand-900"><th className="rounded-l-lg py-2">{tr('Size')}</th><th>{tr('Chest')}</th><th>{tr('Waist')}</th><th className="rounded-r-lg">{tr('Length')}</th></tr></thead>
          <tbody>
            {SIZE_CHART.filter((r) => product.sizes.includes(r[0])).concat(product.sizes.every((s) => !SIZE_CHART.some((r) => r[0] === s)) ? product.sizes.map((s) => [s, '—', '—', '—']) : []).map((r) => (
              <tr key={r[0]} className="border-b border-slate-100">{r.map((c, i) => <td key={i} className={cx('py-2.5', i === 0 && 'font-semibold')}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">Measurements are of the body. If you are between sizes, choose the larger size.</p>
      </Sheet>
    </div>
  )
}

const RoundBtn = ({ label, children, ...p }) => (
  <button type="button" aria-label={label} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-800 shadow-sm backdrop-blur active:scale-95" {...p}>{children}</button>
)

function Accordion({ title, children, defaultOpen }) {
  const tr = useT()
  const [open, setOpen] = useState(!!defaultOpen)
  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold text-slate-900" aria-expanded={open}>
        {title}<ChevronDown size={18} className={cx('transition', open && 'rotate-180')} />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  )
}

function DeliveryCheck({ settings }) {
  const tr = useT()
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState(null)
  const check = (e) => {
    e.preventDefault()
    if (!/^[1-9][0-9]{5}$/.test(pin)) return setMsg({ ok: false, text: 'Enter a valid 6-digit PIN code' })
    const tn = /^6[0-4]/.test(pin)
    const d = new Date()
    d.setDate(d.getDate() + (tn ? 3 : 7))
    setMsg({ ok: true, text: `Delivery by ${fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}${settings.shipping.codEnabled ? ' · COD available' : ''}` })
  }
  return (
    <form onSubmit={check} className="mt-6">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><Truck size={16} /> Check delivery</h3>
      <div className="flex gap-2">
        <Input inputMode="numeric" maxLength={6} placeholder={tr('Enter PIN code')} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
        <Button type="submit" variant="soft">{tr('Check')}</Button>
      </div>
      {msg && <p className={cx('mt-2 text-sm', msg.ok ? 'text-emerald-700' : 'text-rose-600')}>{msg.text}</p>}
    </form>
  )
}

function Reviews({ product }) {
  const tr = useT()
  const { db, user, addReview } = useStore()
  const { toast } = useToast()
  const list = (db.reviews || []).filter((r) => r.productId === product.id)
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const submit = () => {
    if (text.trim().length < 5) return toast('Please write a few words', 'error')
    const r = addReview(product.id, rating, text)
    if (!r.ok) return toast(r.error, 'error')
    toast('Thanks for your review!')
    setOpen(false)
    setText('')
  }
  return (
    <section className="mt-6">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">{tr('Customer Reviews')}</h3>
        {user ? <Button size="sm" variant="soft" onClick={() => setOpen(true)}>{tr('Write a review')}</Button> : <Link to="/login" className="text-sm font-semibold text-brand-600">{tr('Login to review')}</Link>}
      </div>
      {list.length === 0 ? <p className="mt-3 text-sm text-slate-500">{tr('No reviews yet. Be the first to review this product.')}</p> : (
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
        <div className="text-3xl font-bold text-slate-900">{product.rating.toFixed(1)}</div>
        <div>
          <div className="flex text-gold-500">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={i <= Math.round(product.rating) ? 'currentColor' : 'none'} />)}</div>
          <div className="text-xs text-slate-500">Based on {list.length} rating(s)</div>
        </div>
      </div>
      )}
      <div className="mt-3 space-y-3">
        {list.map((r) => (
          <div key={r.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between">
              <Rating value={r.rating} />
              <span className="text-xs text-slate-400">{fmtDate(r.at)}</span>
            </div>
            <p className="mt-2 text-sm text-slate-700">{r.text}</p>
            <p className="mt-1 text-xs font-medium text-slate-500">— {r.name}</p>
          </div>
        ))}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={tr('Write a review')} footer={<Button block onClick={submit}>{tr('Submit review')}</Button>}>
        <div className="flex justify-center gap-2 py-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" aria-label={`${i} star`} onClick={() => setRating(i)} className="text-gold-500">
              <Star size={34} fill={i <= rating ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
        <Textarea className="mt-3" placeholder="How was the fit, fabric and quality?" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} />
      </Sheet>
    </section>
  )
}
