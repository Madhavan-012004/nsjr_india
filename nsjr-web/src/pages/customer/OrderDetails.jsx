import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Check, FileText, MapPin, CreditCard, XCircle, Truck } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { formatAddress } from '../../components/AddressForm.jsx'
import { PageHeader, Button, StatusBadge, PaymentBadge, ConfirmSheet, cx } from '../../components/ui.jsx'
import { inr, fmtDate, fmtDateTime } from '../../lib/format.js'

const FLOW = ['Pending', 'Processing', 'Shipped', 'Delivered']
const LABEL = { Pending: 'Order Placed', Processing: 'Packed & Processing', Shipped: 'Shipped', Delivered: 'Delivered' }

export default function OrderDetails() {
  const { id } = useParams()
  const { db, user, updateOrderStatus } = useStore()
  const { toast } = useToast()
  const [confirm, setConfirm] = useState(false)
  const o = db.orders.find((x) => x.id === id && x.userId === user.id)
  if (!o) return <Navigate to="/orders" replace />

  const cancelled = o.status === 'Cancelled'
  const unpaid = ['unpaid', 'failed'].includes(o.paymentStatus)
  const stepIdx = FLOW.indexOf(o.status)
  const at = (s) => o.timeline.find((t) => t.status === s)?.at
  const canCancel = ['Pending', 'Processing'].includes(o.status)
  const hasInvoice = o.invoiceNo && !cancelled && !unpaid

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-4">
      <PageHeader title={`Order ${o.id}`} subtitle={`Placed on ${fmtDate(o.createdAt)}`} right={<StatusBadge status={o.status} />} />

      {unpaid && !cancelled && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-amber-900"><b>Payment not completed.</b> Complete the payment to confirm this order.</p>
          <Button as={Link} to={`/payment/${o.id}`}>Complete Payment</Button>
        </div>
      )}

      {/* Tracking */}
      <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-900"><Truck size={18} className="text-brand-600" /> Order Tracking</h3>
        {cancelled ? (
          <div className="flex items-center gap-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            <XCircle size={20} /> This order was cancelled on {fmtDateTime(at('Cancelled') || o.createdAt)}.
            {o.paymentStatus === 'refunded' && ' Your refund has been initiated.'}
          </div>
        ) : (
          <ol className="relative ml-3">
            {FLOW.map((s, i) => {
              const done = i <= stepIdx && !unpaid
              return (
                <li key={s} className="relative pb-6 pl-8 last:pb-0">
                  {i < FLOW.length - 1 && <span className={cx('absolute left-0 top-6 h-full w-0.5 -translate-x-1/2', i < stepIdx && !unpaid ? 'bg-emerald-500' : 'bg-slate-200')} />}
                  <span className={cx('absolute left-0 top-0.5 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full', done ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 bg-white')}>
                    {done && <Check size={14} strokeWidth={3} />}
                  </span>
                  <div className={cx('text-sm font-semibold', done ? 'text-slate-900' : 'text-slate-400')}>{LABEL[s]}</div>
                  {done && at(s) && <div className="text-xs text-slate-500">{fmtDateTime(at(s))}</div>}
                </li>
              )
            })}
          </ol>
        )}
        {o.tracking && !cancelled && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl bg-brand-50 p-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 text-sm">
              <div className="text-xs text-slate-500">{o.tracking.courier || 'Courier'} · Tracking ID</div>
              <div className="break-all font-mono text-base font-semibold text-slate-900">{o.tracking.id}</div>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(o.tracking.id).then(() => toast('Tracking ID copied'), () => toast('Could not copy', 'error'))}>Copy ID</Button>
            {o.tracking.url && <Button as="a" href={o.tracking.url} target="_blank" rel="noreferrer" size="sm">Track parcel</Button>}
          </div>
        )}
      </section>

      {/* Items */}
      <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
        <h3 className="mb-3 font-semibold text-slate-900">Items ({o.items.length})</h3>
        <div className="divide-y divide-slate-100">
          {o.items.map((it, i) => (
            <Link key={i} to={`/product/${it.productId}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-50"><ProductImage image={it.image || undefined} art={it.art} color={it.colorHex} partColors={it.partColors} /></div>
              <div className="min-w-0 flex-1 text-sm">
                <div className="line-clamp-2 font-medium text-slate-800">{it.name}</div>
                <div className="mt-0.5 text-xs text-slate-500">Size {it.size} · {it.color} · Qty {it.qty}</div>
                <div className="mt-1 font-semibold text-slate-900">{inr(it.price * it.qty)}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200/70">
          <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-900"><MapPin size={18} className="text-brand-600" /> Delivery Address</h3>
          <div className="font-medium text-slate-800">{o.address.name}</div>
          <div className="text-slate-600">{formatAddress(o.address)}</div>
          <div className="text-slate-500">Mobile: {o.address.phone}</div>
        </section>
        <section className="space-y-1.5 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200/70">
          <h3 className="mb-2 flex items-center justify-between font-semibold text-slate-900">
            <span className="flex items-center gap-2"><CreditCard size={18} className="text-brand-600" /> Payment</span>
            <PaymentBadge status={o.paymentStatus} />
          </h3>
          <Row k="Subtotal" v={inr(o.subtotal)} />
          {o.couponOff > 0 && <Row k={`Coupon (${o.couponCode})`} v={'− ' + inr(o.couponOff)} />}
          <Row k="Shipping" v={o.shipping ? inr(o.shipping) : 'Free'} />
          {o.codCharge > 0 && <Row k="COD charge" v={inr(o.codCharge)} />}
          {o.gst && <Row k={o.gst.mode === 'exclusive' ? 'GST (added)' : 'GST (included)'} v={inr(o.gst.amount)} />}
          <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900"><span>Total</span><span>{inr(o.total)}</span></div>
        </section>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        {hasInvoice && <Button as={Link} to={`/orders/${o.id}/invoice`} variant="outline" block><FileText size={18} /> Download Invoice</Button>}
        {canCancel && <Button variant="ghost" block className="text-rose-600 hover:bg-rose-50" onClick={() => setConfirm(true)}><XCircle size={18} /> Cancel Order</Button>}
      </div>

      <ConfirmSheet open={confirm} onClose={() => setConfirm(false)} danger confirmText="Yes, cancel order" title="Cancel this order?"
        text={o.paymentStatus === 'paid' ? 'Your payment will be refunded to the original payment method within 5–7 working days.' : 'This cannot be undone.'}
        onConfirm={() => { updateOrderStatus(o.id, 'Cancelled'); toast('Order cancelled', 'info') }} />
    </div>
  )
}

const Row = ({ k, v }) => <div className="flex justify-between text-slate-600"><span>{k}</span><span className="font-medium text-slate-800">{v}</span></div>
