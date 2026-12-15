import { Link, Navigate, useParams } from 'react-router-dom'
import { Check, X, Package, RefreshCw } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Button } from '../../components/ui.jsx'
import { inr, fmtDate } from '../../lib/format.js'

export default function PaymentResult({ success }) {
  const { orderId } = useParams()
  const { db, user } = useStore()
  const order = db.orders.find((o) => o.id === orderId && o.userId === user.id)
  if (!order) return <Navigate to="/orders" replace />

  const eta = new Date(order.createdAt)
  eta.setDate(eta.getDate() + (order.address.state === 'Tamil Nadu' ? 3 : 7))

  if (success) {
    return (
      <div className="animate-fade-up mx-auto flex max-w-md flex-col items-center py-10 text-center">
        <div className="animate-pop flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"><Check size={36} strokeWidth={3} /></div>
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold text-brand-900">{order.paymentStatus === 'cod' ? 'Order Placed!' : 'Payment Successful!'}</h1>
        <p className="mt-2 text-sm text-slate-600">Thank you for shopping with {db.settings.store.name}. Your order has been confirmed.</p>
        <div className="mt-6 w-full space-y-2 rounded-2xl bg-white p-4 text-left text-sm ring-1 ring-slate-200/70">
          <Row k="Order ID" v={order.id} />
          <Row k="Amount" v={inr(order.total)} />
          <Row k="Payment" v={order.paymentStatus === 'cod' ? 'Cash on Delivery' : `Paid via ${order.paymentMode || 'Online'}`} />
          <Row k="Expected delivery" v={fmtDate(eta, { weekday: 'short', day: 'numeric', month: 'short' })} />
        </div>
        <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
          <Button as={Link} to={`/orders/${order.id}`} block size="lg"><Package size={18} /> Track Order</Button>
          <Button as={Link} to="/" variant="outline" block size="lg">Continue Shopping</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto flex max-w-md flex-col items-center py-10 text-center">
      <div className="animate-pop flex h-24 w-24 items-center justify-center rounded-full bg-rose-100">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg shadow-rose-500/30"><X size={36} strokeWidth={3} /></div>
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold text-brand-900">Payment Failed</h1>
      <p className="mt-2 text-sm text-slate-600">Don't worry – no money was deducted. If any amount was debited, it will be refunded automatically within 5–7 working days.</p>
      <div className="mt-6 w-full space-y-2 rounded-2xl bg-white p-4 text-left text-sm ring-1 ring-slate-200/70">
        <Row k="Order ID" v={order.id} />
        <Row k="Amount" v={inr(order.total)} />
      </div>
      <div className="mt-6 flex w-full flex-col gap-2">
        <Button as={Link} to={`/payment/${order.id}`} replace block size="lg"><RefreshCw size={18} /> Retry Payment</Button>
        <Button as={Link} to="/cart" variant="outline" block size="lg">Back to Cart</Button>
      </div>
    </div>
  )
}

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4"><span className="text-slate-500">{k}</span><span className="text-right font-semibold text-slate-900">{v}</span></div>
)
