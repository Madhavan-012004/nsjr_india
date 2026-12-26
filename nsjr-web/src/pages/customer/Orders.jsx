import { Link } from 'react-router-dom'
import { Package, ChevronRight } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { PageHeader, EmptyState, Button, StatusBadge, PaymentBadge } from '../../components/ui.jsx'
import { inr, fmtDate } from '../../lib/format.js'

export default function Orders() {
  const { db, user } = useStore()
  const orders = db.orders.filter((o) => o.userId === user.id)
  return (
    <div className="animate-fade-up mx-auto max-w-3xl">
      <PageHeader title="My Orders" subtitle={orders.length ? `${orders.length} order(s)` : undefined} />
      {orders.length === 0 ? (
        <EmptyState icon={Package} title="No orders yet" text="When you place an order, it will appear here." action={<Button as={Link} to="/shop/all">Start Shopping</Button>} />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="block rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 transition hover:ring-brand-300">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{o.id}</div>
                  <div className="text-xs text-slate-500">Placed on {fmtDate(o.createdAt)}</div>
                  {o.tracking && o.status !== 'Cancelled' && <div className="text-xs font-semibold text-brand-600">{o.tracking.courier || 'Courier'} · {o.tracking.id}</div>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={o.status} />
                  {['unpaid', 'failed'].includes(o.paymentStatus) && o.status !== 'Cancelled' && <PaymentBadge status={o.paymentStatus} />}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((it, i) => (
                    <div key={i} className="h-14 w-11 overflow-hidden rounded-lg bg-brand-50 ring-2 ring-white"><ProductImage image={it.image || undefined} art={it.art} color={it.colorHex} partColors={it.partColors} /></div>
                  ))}
                </div>
                <div className="min-w-0 flex-1 pl-2 text-sm text-slate-600">
                  <div className="truncate">{o.items[0].name}{o.items.length > 1 && ` + ${o.items.length - 1} more`}</div>
                  <div className="font-semibold text-slate-900">{inr(o.total)}</div>
                </div>
                <ChevronRight size={18} className="text-slate-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
