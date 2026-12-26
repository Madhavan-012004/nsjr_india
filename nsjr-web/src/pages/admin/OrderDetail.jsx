import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, FileText, Phone, Mail, MapPin, MessageCircle } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel } from '../../components/admin.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { formatAddress } from '../../components/AddressForm.jsx'
import { Button, StatusBadge, PaymentBadge, ConfirmSheet, EmptyState, Field, Input, cx } from '../../components/ui.jsx'
import { inr, fmtDateTime } from '../../lib/format.js'

const FLOW = ['Pending', 'Processing', 'Shipped', 'Delivered']

export default function OrderDetail() {
  const { id } = useParams()
  const { db, updateOrderStatus, saveTracking } = useStore()
  const { toast } = useToast()
  const [cancel, setCancel] = useState(false)
  const o = db.orders.find((x) => x.id === id)
  if (!o) return <EmptyState title="Order not found" action={<Button as={Link} to="/admin/orders">Back to orders</Button>} />

  const idx = FLOW.indexOf(o.status)
  const next = idx >= 0 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null
  const unpaid = ['unpaid', 'failed'].includes(o.paymentStatus)
  const cancelled = o.status === 'Cancelled'
  const wa = o.customerPhone.replace(/\D/g, '')

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/admin/orders" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white"><ArrowLeft size={20} /></Link>
        <div className="flex-1">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">{o.id} <StatusBadge status={o.status} /></h2>
          <p className="text-xs text-slate-500">Placed {fmtDateTime(o.createdAt)}</p>
        </div>
        {o.invoiceNo && !cancelled && !unpaid && <Button as={Link} to={`/admin/invoices/${o.id}`} variant="outline" size="sm"><FileText size={16} /> Invoice</Button>}
      </div>

      {unpaid && !cancelled && <div className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">The customer has not completed payment for this order. Stock is not reserved until payment succeeds.</div>}

      <Panel title="Order Status">
        <div className="no-scrollbar flex items-center overflow-x-auto pb-1">
          {FLOW.map((s, i) => {
            const done = !cancelled && i <= idx
            return (
              <div key={s} className="flex shrink-0 items-center">
                <div className="flex flex-col items-center gap-1">
                  <span className={cx('flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold', done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400')}>{done ? <Check size={16} /> : i + 1}</span>
                  <span className={cx('text-xs font-medium', done ? 'text-slate-900' : 'text-slate-400')}>{s}</span>
                </div>
                {i < FLOW.length - 1 && <span className={cx('mx-2 mb-5 h-0.5 w-10 sm:w-20', !cancelled && i < idx ? 'bg-emerald-500' : 'bg-slate-200')} />}
              </div>
            )
          })}
        </div>
        {!cancelled && (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {next && <Button disabled={unpaid} onClick={() => { updateOrderStatus(o.id, next); toast(next === 'Shipped' && !o.tracking ? 'Marked as Shipped. Add the courier tracking ID below.' : `Marked as ${next}`) }}>Mark as {next}</Button>}
            {['Pending', 'Processing', 'Shipped'].includes(o.status) && <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setCancel(true)}>Cancel order</Button>}
          </div>
        )}
        <ol className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          {[...o.timeline].reverse().map((t, i) => <li key={i}><b className="text-slate-700">{t.status}</b> · {fmtDateTime(t.at)}</li>)}
        </ol>
      </Panel>

      {!cancelled && <TrackingPanel key={o.id} order={o} save={saveTracking} toast={toast} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title={`Items (${o.items.length})`} className="lg:col-span-2" bodyClass="divide-y divide-slate-100 px-4">
          {o.items.map((it, i) => (
            <div key={i} className="flex gap-3 py-3">
              <div className="h-16 w-13 shrink-0 overflow-hidden rounded-lg"><ProductImage image={it.image || undefined} art={it.art} color={it.colorHex} /></div>
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-medium text-slate-900">{it.name}</div>
                <div className="text-xs text-slate-500">{it.sku} · Size <b>{it.size}</b> · {it.color}</div>
                <div className="text-xs text-slate-500">{inr(it.price)} × {it.qty}</div>
              </div>
              <div className="text-sm font-semibold">{inr(it.price * it.qty)}</div>
            </div>
          ))}
          <div className="space-y-1 py-3 text-sm">
            <Row k="Subtotal" v={inr(o.subtotal)} />
            {o.couponOff > 0 && <Row k={`Coupon ${o.couponCode}`} v={'− ' + inr(o.couponOff)} />}
            <Row k="Shipping" v={o.shipping ? inr(o.shipping) : 'Free'} />
            {o.codCharge > 0 && <Row k="COD charge" v={inr(o.codCharge)} />}
            {o.gst && <Row k={o.gst.mode === 'exclusive' ? 'GST (added)' : 'GST (included)'} v={inr(o.gst.amount)} />}
            <div className="flex justify-between pt-1 text-base font-bold text-slate-900"><span>Total</span><span>{inr(o.total)}</span></div>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title="Customer">
            <div className="space-y-2 text-sm">
              <Link to={`/admin/customers/${o.userId}`} className="font-semibold text-brand-700">{o.customerName}</Link>
              <a href={`tel:${o.customerPhone}`} className="flex items-center gap-2 text-slate-600"><Phone size={15} />{o.customerPhone}</a>
              <a href={`mailto:${o.customerEmail}`} className="flex items-center gap-2 text-slate-600"><Mail size={15} />{o.customerEmail}</a>
              <a href={`https://wa.me/91${wa}?text=${encodeURIComponent(`Hello ${o.customerName}, regarding your EMERME INDIA order ${o.id}`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><MessageCircle size={15} />WhatsApp customer</a>
            </div>
          </Panel>
          <Panel title="Shipping Address">
            <div className="flex gap-2 text-sm text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0" /><div><b className="text-slate-800">{o.address.name}</b><br />{formatAddress(o.address)}<br />{o.address.phone}</div></div>
          </Panel>
          <Panel title="Payment">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between"><span className="text-slate-500">Status</span><PaymentBadge status={o.paymentStatus} /></div>
              <Row k="Method" v={o.paymentMethod === 'cod' ? 'Cash on Delivery' : `Online${o.paymentMode ? ` (${o.paymentMode})` : ''}`} />
              {o.transactionId && <Row k="Transaction" v={o.transactionId} />}
              {o.invoiceNo && <Row k="Invoice" v={o.invoiceNo} />}
            </div>
          </Panel>
        </div>
      </div>
      <ConfirmSheet open={cancel} onClose={() => setCancel(false)} danger title="Cancel this order?" confirmText="Cancel order"
        text={`Stock will be added back${o.paymentStatus === 'paid' ? ' and the payment will be marked for refund' : ''}.`}
        onConfirm={() => { updateOrderStatus(o.id, 'Cancelled'); toast('Order cancelled', 'info') }} />
    </div>
  )
}

function TrackingPanel({ order, save, toast }) {
  const [v, setV] = useState(() => ({ courier: '', id: '', url: '', ...order.tracking }))
  const submit = (e) => {
    e.preventDefault()
    const r = save(order.id, v)
    toast(r.ok ? (v.id.trim() ? 'Tracking saved. The customer can now see it.' : 'Tracking removed') : r.error, r.ok ? 'success' : 'error')
  }
  return (
    <Panel title="Courier Tracking">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
        <Field label="Courier name"><Input value={v.courier} maxLength={60} placeholder="e.g. DTDC" onChange={(e) => setV({ ...v, courier: e.target.value })} /></Field>
        <Field label="Tracking ID"><Input value={v.id} maxLength={60} onChange={(e) => setV({ ...v, id: e.target.value })} /></Field>
        <Field label="Tracking link (optional)"><Input value={v.url} placeholder="https://…" onChange={(e) => setV({ ...v, url: e.target.value })} /></Field>
        <div className="sm:col-span-3"><Button type="submit">Save tracking</Button></div>
      </form>
    </Panel>
  )
}

const Row = ({ k, v }) => <div className="flex justify-between gap-3 text-slate-600"><span>{k}</span><span className="truncate font-medium text-slate-800">{v}</span></div>
