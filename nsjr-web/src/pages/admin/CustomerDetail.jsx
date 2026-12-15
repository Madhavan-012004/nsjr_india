import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Phone, Mail, MapPin, MessageCircle } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Panel, StatCard } from '../../components/admin.jsx'
import { formatAddress } from '../../components/AddressForm.jsx'
import { Button, StatusBadge, EmptyState } from '../../components/ui.jsx'
import { salesOrders, productSales } from '../../lib/analytics.js'
import { inr, fmtDate, initials } from '../../lib/format.js'

export default function CustomerDetail() {
  const { id } = useParams()
  const { db } = useStore()
  const u = db.users.find((x) => x.id === id)
  if (!u) return <EmptyState title="Customer not found" action={<Button as={Link} to="/admin/customers">Back</Button>} />
  const orders = db.orders.filter((o) => o.userId === u.id)
  const sales = salesOrders(orders)
  const spent = sales.reduce((a, o) => a + o.total, 0)
  const top = productSales(sales).slice(0, 5)

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/admin/customers" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white"><ArrowLeft size={20} /></Link>
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-800 text-lg font-bold text-white">{initials(u.name)}</div>
        <div><h2 className="text-lg font-bold text-slate-900">{u.name}</h2><p className="text-xs text-slate-500">Customer since {fmtDate(u.createdAt)}</p></div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Orders" value={orders.length} />
        <StatCard label="Total spent" value={inr(spent)} tone="green" />
        <StatCard label="Avg. order" value={inr(sales.length ? Math.round(spent / sales.length) : 0)} tone="blue" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Panel title="Contact">
            <div className="space-y-2 text-sm text-slate-600">
              {u.phone && <a href={`tel:${u.phone}`} className="flex items-center gap-2"><Phone size={15} />+91 {u.phone}</a>}
              <a href={`mailto:${u.email}`} className="flex items-center gap-2"><Mail size={15} />{u.email}</a>
              {u.phone && <a href={`https://wa.me/91${u.phone}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><MessageCircle size={15} />WhatsApp</a>}
            </div>
          </Panel>
          <Panel title="Addresses">
            {u.addresses.length ? u.addresses.map((a) => <div key={a.id} className="mb-2 flex gap-2 text-sm text-slate-600 last:mb-0"><MapPin size={15} className="mt-0.5 shrink-0" />{formatAddress(a)}</div>) : <p className="text-sm text-slate-500">No saved addresses</p>}
          </Panel>
          {top.length > 0 && (
            <Panel title="Most purchased">
              {top.map((p) => <div key={p.productId} className="flex justify-between py-1 text-sm"><span className="truncate text-slate-700">{p.name}</span><span className="font-semibold">×{p.qty}</span></div>)}
            </Panel>
          )}
        </div>
        <Panel title="Purchase History" className="lg:col-span-2" bodyClass="divide-y divide-slate-100">
          {orders.length ? orders.map((o) => (
            <Link key={o.id} to={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
              <div><div className="text-sm font-semibold text-slate-900">{o.id}</div><div className="text-xs text-slate-500">{fmtDate(o.createdAt)} · {o.items.length} item(s)</div></div>
              <div className="flex items-center gap-3"><StatusBadge status={o.status} /><span className="text-sm font-semibold">{inr(o.total)}</span></div>
            </Link>
          )) : <p className="p-4 text-sm text-slate-500">No orders yet.</p>}
        </Panel>
      </div>
    </div>
  )
}
