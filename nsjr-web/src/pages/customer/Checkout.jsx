import { useT } from '../../lib/i18n.jsx'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { MapPin, Plus, Ticket, CreditCard, Banknote, Check, X, ShieldCheck } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import AddressForm, { formatAddress } from '../../components/AddressForm.jsx'
import { PageHeader, Button, Input, Sheet, cx } from '../../components/ui.jsx'
import { computeTotals, couponCheck, effPrice } from '../../lib/pricing.js'
import { inr } from '../../lib/format.js'

export default function Checkout() {
  const tr = useT()
  const { db, user, cartLines, saveAddress, findCoupon, createOrder } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const addresses = user.addresses
  const [addrId, setAddrId] = useState((addresses.find((a) => a.isDefault) || addresses[0])?.id)
  const [addrSheet, setAddrSheet] = useState(false)
  const [code, setCode] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [method, setMethod] = useState('online')
  const [placing, setPlacing] = useState(false)

  if (!cartLines.length) return <Navigate to="/cart" replace />

  const t = computeTotals(cartLines, coupon, db.settings, method)
  const address = addresses.find((a) => a.id === addrId)
  const publicCoupons = db.coupons.filter((c) => c.public && c.active)

  const apply = (value = code) => {
    const c = findCoupon(value)
    const chk = couponCheck(c, t.subtotal)
    if (!chk.ok) { setCouponMsg(chk.error); setCoupon(null); return }
    setCoupon(c)
    setCode(c.code)
    setCouponMsg('')
    toast(`Coupon ${c.code} applied`)
  }

  const place = () => {
    if (!address) { setAddrSheet(true); return toast('Please add a delivery address', 'error') }
    setPlacing(true)
    const r = createOrder({ address, paymentMethod: method, couponCode: coupon?.code })
    setPlacing(false)
    if (!r.ok) return toast(r.error, 'error')
    nav(method === 'cod' ? `/order-success/${r.order.id}` : `/payment/${r.order.id}`, { replace: true })
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title={tr('Checkout')} />
      <Steps />
      <div className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-8">
        <div className="space-y-4">
          {/* Address */}
          <Section icon={MapPin} title="Delivery Address" action={addresses.length > 0 && <button className="text-sm font-semibold text-brand-600" onClick={() => setAddrSheet(true)}>Add new</button>}>
            {addresses.length === 0 ? (
              <button onClick={() => setAddrSheet(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-200 py-6 text-sm font-semibold text-brand-700">
                <Plus size={18} /> Add delivery address
              </button>
            ) : (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <label key={a.id} className={cx('flex cursor-pointer gap-3 rounded-xl border p-3 transition', addrId === a.id ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200')}>
                    <input type="radio" name="addr" className="mt-1 h-4 w-4 accent-brand-700" checked={addrId === a.id} onChange={() => setAddrId(a.id)} />
                    <div className="text-sm">
                      <div className="font-semibold text-slate-900">{a.name} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{a.label}</span></div>
                      <div className="mt-0.5 text-slate-600">{formatAddress(a)}</div>
                      <div className="text-slate-500">Mobile: {a.phone}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </Section>

          {/* Items */}
          <Section title={`Order Summary (${cartLines.length})`}>
            <div className="divide-y divide-slate-100">
              {cartLines.map((l) => (
                <div key={l.key} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="h-16 w-13 shrink-0 overflow-hidden rounded-lg bg-brand-50"><ProductImage product={l.product} colorName={l.color} color={l.colorHex} partColors={l.partColors} /></div>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-medium text-slate-800">{l.product.name}</div>
                    <div className="text-xs text-slate-500">Size {l.size} · {l.color} · Qty {l.qty}</div>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{inr(effPrice(l.product) * l.qty)}</div>
                </div>
              ))}
            </div>
            <Link to="/cart" className="mt-3 inline-block text-sm font-semibold text-brand-600">Edit cart</Link>
          </Section>

          {/* Coupon */}
          <Section icon={Ticket} title="Apply Coupon">
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-sm">
                  <div className="font-mono font-bold text-emerald-800">{coupon.code}</div>
                  <div className="text-emerald-700">{t.couponOff ? `You save ${inr(t.couponOff)}` : 'Free shipping applied'}</div>
                </div>
                <button aria-label="Remove coupon" onClick={() => { setCoupon(null); setCode('') }} className="flex h-9 w-9 items-center justify-center rounded-full text-emerald-800 hover:bg-emerald-100"><X size={18} /></button>
              </div>
            ) : (
              <>
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); apply() }}>
                  <Input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setCouponMsg('') }} placeholder="Enter coupon code" className="font-mono uppercase" />
                  <Button type="submit" variant="soft" disabled={!code.trim()}>Apply</Button>
                </form>
                {couponMsg && <p className="mt-2 text-sm text-rose-600">{couponMsg}</p>}
                {publicCoupons.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {publicCoupons.map((c) => {
                      const ok = couponCheck(c, t.subtotal).ok
                      return (
                        <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 p-3">
                          <div className="min-w-0 text-sm">
                            <div className="font-mono font-bold text-brand-800">{c.code}</div>
                            <div className="text-xs text-slate-500">{c.description}</div>
                          </div>
                          <Button size="sm" variant={ok ? 'outline' : 'ghost'} disabled={!ok} onClick={() => apply(c.code)}>{ok ? 'Apply' : 'Not eligible'}</Button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </Section>

          {/* Payment */}
          <Section icon={CreditCard} title="Payment Method">
            <div className="space-y-2">
              <PayOption checked={method === 'online'} onChange={() => setMethod('online')} icon={CreditCard} title="Pay Online" text="UPI · Credit / Debit Card · Net Banking · Wallets" />
              {db.settings.shipping.codEnabled && (
                <PayOption checked={method === 'cod'} onChange={() => setMethod('cod')} icon={Banknote} title="Cash on Delivery" text={db.settings.shipping.codCharge ? `Extra ${inr(db.settings.shipping.codCharge)} COD charge` : 'Pay in cash or UPI when your order arrives'} />
              )}
            </div>
          </Section>
        </div>

        <aside className="mt-4 lg:mt-0">
          <div className="space-y-2.5 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200/70 lg:sticky lg:top-32">
            <h3 className="font-semibold text-slate-900">{tr('Price Details')}</h3>
            <Row label={tr('Total MRP')} value={inr(t.mrpTotal)} />
            <Row label={tr('Discount on MRP')} value={'− ' + inr(t.productSavings)} green />
            {coupon && t.couponOff > 0 && <Row label={`Coupon (${coupon.code})`} value={'− ' + inr(t.couponOff)} green />}
            <Row label={tr('Shipping')} value={t.shipping ? inr(t.shipping) : tr('FREE')} green={!t.shipping} />
            {t.codCharge > 0 && <Row label={tr('COD charge')} value={inr(t.codCharge)} />}
            {t.gst && <Row label={t.gst.mode === 'exclusive' ? 'GST (added)' : 'GST (included)'} value={inr(t.gst.amount)} />}
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-2.5 text-base font-bold text-slate-900"><span>{tr('Amount Payable')}</span><span>{inr(t.total)}</span></div>
            <p className="flex items-center gap-1.5 text-xs text-slate-500"><ShieldCheck size={14} className="text-emerald-600" /> Safe & secure payments</p>
            <div className="hidden lg:block"><Button block size="lg" disabled={placing} onClick={place}>{method === 'cod' ? 'Place Order' : `Pay ${inr(t.total)}`}</Button></div>
          </div>
        </aside>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="flex-1">
            <div className="text-lg font-bold text-slate-900">{inr(t.total)}</div>
            <div className="text-xs text-slate-500">{method === 'cod' ? 'Cash on Delivery' : 'Pay online'}</div>
          </div>
          <Button size="lg" className="flex-1" disabled={placing} onClick={place}>{method === 'cod' ? 'Place Order' : 'Proceed to Pay'}</Button>
        </div>
      </div>
      <div className="h-20 lg:hidden" />

      <Sheet open={addrSheet} onClose={() => setAddrSheet(false)} title="Add delivery address">
        <AddressForm
          defaults={{ name: user.name, phone: user.phone }}
          submitText="Save & Deliver Here"
          onSubmit={(a) => { const id = saveAddress(a); setAddrId(id); setAddrSheet(false); toast('Address saved') }}
        />
      </Sheet>
    </div>
  )
}

function Steps() {
  const steps = ['Cart', 'Checkout', 'Payment']
  return (
    <div className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <span className={cx('flex h-6 w-6 items-center justify-center rounded-full', i < 1 ? 'bg-emerald-500 text-white' : i === 1 ? 'bg-brand-800 text-white' : 'bg-slate-200 text-slate-500')}>
            {i < 1 ? <Check size={14} /> : i + 1}
          </span>
          <span className={i === 1 ? 'text-brand-800' : 'text-slate-500'}>{s}</span>
          {i < steps.length - 1 && <span className="h-px w-6 bg-slate-300" />}
        </div>
      ))}
    </div>
  )
}

const Section = ({ icon: Icon, title, action, children }) => (
  <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="flex items-center gap-2 font-semibold text-slate-900">{Icon && <Icon size={18} className="text-brand-600" />}{title}</h3>
      {action}
    </div>
    {children}
  </section>
)

const PayOption = ({ checked, onChange, icon: Icon, title, text }) => (
  <label className={cx('flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition', checked ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200')}>
    <input type="radio" name="pay" className="h-4 w-4 accent-brand-700" checked={checked} onChange={onChange} />
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-slate-200"><Icon size={20} /></span>
    <span className="text-sm"><span className="block font-semibold text-slate-900">{title}</span><span className="text-xs text-slate-500">{text}</span></span>
  </label>
)

const Row = ({ label, value, green }) => (
  <div className="flex justify-between text-slate-600"><span>{label}</span><span className={green ? 'font-medium text-emerald-600' : 'font-medium text-slate-800'}>{value}</span></div>
)
