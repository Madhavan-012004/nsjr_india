import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Smartphone, CreditCard, Landmark, Wallet, ShieldCheck, Lock, FlaskConical } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Button, PageHeader, Spinner, cx } from '../../components/ui.jsx'
import { inr } from '../../lib/format.js'

const METHODS = [
  { id: 'UPI', icon: Smartphone, title: 'UPI', text: 'Google Pay, PhonePe, Paytm & more' },
  { id: 'Card', icon: CreditCard, title: 'Credit / Debit Card', text: 'Visa, Mastercard, RuPay' },
  { id: 'Net Banking', icon: Landmark, title: 'Net Banking', text: 'All major Indian banks' },
  { id: 'Wallet', icon: Wallet, title: 'Wallets', text: 'Paytm, Amazon Pay, Mobikwik' },
]

/**
 * Payment step – TEST MODE.
 * At deployment this page opens the real Razorpay Checkout (order created on the server,
 * signature verified on the server). No card/UPI details are collected here.
 */
export default function Payment() {
  const { orderId } = useParams()
  const { db, user, completePayment, failPayment } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const [method, setMethod] = useState('UPI')
  const [busy, setBusy] = useState(false)
  const order = db.orders.find((o) => o.id === orderId && o.userId === user.id)

  if (!order) return <Navigate to="/orders" replace />
  if (order.paymentStatus === 'paid' || order.paymentStatus === 'cod') return <Navigate to={`/order-success/${order.id}`} replace />
  if (order.status === 'Cancelled') return <Navigate to={`/orders/${order.id}`} replace />

  const run = (success) => {
    setBusy(true)
    setTimeout(() => {
      if (success) {
        const r = completePayment(order.id, method)
        if (!r.ok) { toast(r.error, 'error'); failPayment(order.id); nav(`/payment-failed/${order.id}`, { replace: true }); return }
        nav(`/order-success/${order.id}`, { replace: true })
      } else {
        failPayment(order.id)
        nav(`/payment-failed/${order.id}`, { replace: true })
      }
    }, 1200)
  }

  return (
    <div className="animate-fade-up mx-auto max-w-lg">
      <PageHeader title="Payment" subtitle={`Order ${order.id}`} />
      <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <div className="bg-gradient-to-br from-brand-900 to-brand-700 p-5 text-white">
          <div className="text-xs uppercase tracking-wider text-brand-200">Amount to pay</div>
          <div className="mt-1 text-3xl font-bold">{inr(order.total)}</div>
          <div className="mt-1 text-xs text-brand-200">{order.items.length} item(s) · Deliver to {order.address.city}</div>
        </div>
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs font-medium text-amber-800">
          <FlaskConical size={15} className="shrink-0" /> Test mode – no real money is charged. Razorpay is connected at deployment.
        </div>
        <div className="space-y-2 p-4">
          <h3 className="px-1 text-sm font-semibold text-slate-900">Choose payment method</h3>
          {METHODS.map(({ id, icon: Icon, title, text }) => (
            <label key={id} className={cx('flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition', method === id ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200')}>
              <input type="radio" name="m" className="h-4 w-4 accent-brand-700" checked={method === id} onChange={() => setMethod(id)} />
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-slate-200"><Icon size={20} /></span>
              <span className="text-sm"><span className="block font-semibold text-slate-900">{title}</span><span className="text-xs text-slate-500">{text}</span></span>
            </label>
          ))}
        </div>
        <div className="space-y-2 border-t border-slate-100 p-4">
          <Button block size="lg" disabled={busy} onClick={() => run(true)}>
            {busy ? <><Spinner /> Processing…</> : <><Lock size={16} /> Pay {inr(order.total)}</>}
          </Button>
          <Button block variant="ghost" size="sm" disabled={busy} onClick={() => run(false)}>Simulate a failed payment</Button>
        </div>
      </div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500"><ShieldCheck size={14} className="text-emerald-600" /> 100% secure payments · PCI-DSS compliant gateway</p>
    </div>
  )
}
