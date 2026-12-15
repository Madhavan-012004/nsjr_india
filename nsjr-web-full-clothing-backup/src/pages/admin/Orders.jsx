import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ChevronRight, ClipboardList } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Tabs } from '../../components/admin.jsx'
import { Input, StatusBadge, PaymentBadge, EmptyState } from '../../components/ui.jsx'
import { inr, fmtDateTime } from '../../lib/format.js'

const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']

export default function Orders() {
  const { db } = useStore()
  const [tab, setTab] = useState('All')
  const [q, setQ] = useState('')
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, db.orders.filter((o) => o.status === s).length])), [db.orders])
  const list = db.orders.filter((o) => (tab === 'All' || o.status === tab) && (!q || [o.id, o.customerName, o.customerPhone].join(' ').toLowerCase().includes(q.toLowerCase())))

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Tabs tabs={[['All', 'All', db.orders.length], ...STATUSES.map((s) => [s, s, counts[s]])]} value={tab} onChange={setTab} />
        <div className="relative lg:ml-auto lg:w-72">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order ID, customer or phone" className="pl-10" />
        </div>
      </div>
      {!list.length ? <EmptyState icon={ClipboardList} title="No orders" text="Orders in this status will appear here." /> : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          <div className="hidden grid-cols-[1.2fr_1.5fr_1fr_1fr_1fr_24px] gap-3 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
            <span>Order</span><span>Customer</span><span>Amount</span><span>Payment</span><span>Status</span><span />
          </div>
          <div className="divide-y divide-slate-100">
            {list.map((o) => (
              <Link key={o.id} to={`/admin/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-slate-50 md:grid-cols-[1.2fr_1.5fr_1fr_1fr_1fr_24px]">
                <div><div className="text-sm font-semibold text-slate-900">{o.id}</div><div className="text-xs text-slate-500">{fmtDateTime(o.createdAt)}</div></div>
                <div className="text-right md:hidden"><div className="text-sm font-bold">{inr(o.total)}</div></div>
                <div className="text-sm text-slate-700 md:block"><div className="truncate">{o.customerName}</div><div className="text-xs text-slate-500">{o.items.reduce((a, i) => a + i.qty, 0)} item(s) · {o.address.city}</div></div>
                <div className="hidden text-sm font-semibold text-slate-900 md:block">{inr(o.total)}</div>
                <div className="flex items-center justify-end gap-1.5 md:hidden"><StatusBadge status={o.status} /></div>
                <div className="col-span-2 md:col-span-1"><PaymentBadge status={o.paymentStatus} /></div>
                <div className="hidden md:block"><StatusBadge status={o.status} /></div>
                <ChevronRight size={18} className="hidden text-slate-300 md:block" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
