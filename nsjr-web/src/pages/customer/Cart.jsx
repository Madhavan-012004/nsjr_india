import { useT } from '../../lib/i18n.jsx'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Trash2, Heart, Truck, TriangleAlert } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { PageHeader, Button, EmptyState, QtyStepper, Price } from '../../components/ui.jsx'
import { computeTotals, effPrice } from '../../lib/pricing.js'
import { inr } from '../../lib/format.js'

export default function Cart() {
  const tr = useT()
  const { db, cartLines, cartCount, updateCartQty, removeFromCart, toggleWishlist, session, user } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const t = computeTotals(cartLines, null, db.settings)
  const problems = cartLines.filter((l) => l.qty > l.available)

  if (!user) {
    return (
      <>
        <PageHeader title={tr('My Cart')} />
        <EmptyState icon={ShoppingBag} title={tr('Login to see your cart')} text="Your cart is saved to your account, so it's here whenever you come back." action={<Button as={Link} to="/login?next=/cart">{tr('Login / Sign up')}</Button>} />
      </>
    )
  }

  if (!cartLines.length) {
    return (
      <>
        <PageHeader title={tr('My Cart')} />
        <EmptyState icon={ShoppingBag} title={tr('Your cart is empty')} text="Looks like you haven't added anything yet. Explore our latest collections!" action={<Button as={Link} to="/shop/all">{tr('Start Shopping')}</Button>} />
      </>
    )
  }

  const moveToWishlist = (l) => {
    if (!session.wishlist.includes(l.productId)) toggleWishlist(l.productId)
    removeFromCart(l.key)
    toast('Moved to wishlist', 'info')
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title={tr('My Cart')} subtitle={`${cartCount} item${cartCount > 1 ? 's' : ''}`} />
      <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="space-y-3">
          {t.freeShipGap > 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800">
              <Truck size={18} className="shrink-0" /> Add <b>{inr(t.freeShipGap)}</b> more for FREE shipping
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
              <Truck size={18} className="shrink-0" /> Yay! You get FREE shipping on this order
            </div>
          )}
          {cartLines.map((l) => (
            <div key={l.key} className="flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200/70">
              <Link to={`/product/${l.productId}`} className="h-28 w-22 shrink-0 overflow-hidden rounded-xl bg-brand-50">
                <ProductImage product={l.product} colorName={l.color} color={l.colorHex} partColors={l.partColors} />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link to={`/product/${l.productId}`} className="line-clamp-2 text-sm font-medium text-slate-800">{l.product.name}</Link>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium">Size {l.size}</span>
                  <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full border border-black/10" style={{ background: l.colorHex }} />{l.color}</span>
                </div>
                <Price price={effPrice(l.product) * l.qty} mrp={l.product.mrp * l.qty} size="sm" className="mt-1.5" />
                {l.qty > l.available && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600"><TriangleAlert size={13} />{l.available ? `Only ${l.available} available` : 'Out of stock'}</p>
                )}
                <div className="mt-auto flex items-center justify-between pt-2">
                  <QtyStepper size="sm" value={l.qty} max={Math.max(1, Math.min(l.available, 10))} onChange={(q) => updateCartQty(l.key, q)} />
                  <div className="flex">
                    <button aria-label={tr('Move to wishlist')} onClick={() => moveToWishlist(l)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Heart size={17} /></button>
                    <button aria-label={tr('Remove')} onClick={() => { removeFromCart(l.key); toast('Removed from cart', 'info') }} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={17} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="mt-5 lg:mt-0">
          <div className="space-y-2.5 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200/70 lg:sticky lg:top-32">
            <h3 className="font-semibold text-slate-900">{tr('Price Details')}</h3>
            <Row label={`Price (${cartCount} items)`} value={inr(t.mrpTotal)} />
            <Row label={tr('Discount')} value={'− ' + inr(t.productSavings)} green />
            <Row label={tr('Shipping')} value={t.shipping ? inr(t.shipping) : tr('FREE')} green={!t.shipping} />
            {t.gst && <Row label={t.gst.mode === 'exclusive' ? 'GST (added)' : 'GST (included)'} value={inr(t.gst.amount)} />}
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-2.5 text-base font-bold text-slate-900"><span>{tr('Total')}</span><span>{inr(t.total)}</span></div>
            {t.productSavings > 0 && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-700">You save {inr(t.productSavings)} on this order 🎉</p>}
            <p className="text-xs text-slate-500">{tr('Apply coupons at checkout.')}</p>
            <div className="hidden lg:block"><Button block size="lg" disabled={problems.length > 0} onClick={() => nav(user ? '/checkout' : '/login?next=/checkout')}>{tr('Proceed to Checkout')}</Button></div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky checkout bar (sits above the bottom nav) */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white px-4 py-3 backdrop-blur md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="flex-1">
            <div className="text-lg font-bold text-slate-900">{inr(t.total)}</div>
            <div className="text-xs text-emerald-600">You save {inr(t.productSavings)}</div>
          </div>
          <Button size="lg" className="flex-1" disabled={problems.length > 0} onClick={() => nav(user ? '/checkout' : '/login?next=/checkout')}>{tr('Checkout')}</Button>
        </div>
      </div>
      <div className="h-20 lg:hidden" />
    </div>
  )
}

const Row = ({ label, value, green }) => (
  <div className="flex justify-between text-slate-600"><span>{label}</span><span className={green ? 'font-medium text-emerald-600' : 'font-medium text-slate-800'}>{value}</span></div>
)
