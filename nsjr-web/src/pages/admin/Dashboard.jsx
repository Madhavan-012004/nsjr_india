import { Link } from 'react-router-dom'
import { IndianRupee, ShoppingBag, Clock, Users, TriangleAlert, PackageX, Plus, Megaphone, Ticket, FileText, ChevronRight } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { StatCard, Panel, BarChart } from '../../components/admin.jsx'
import { StatusBadge, PaymentBadge } from '../../components/ui.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { salesOrders, sum, inRange, byDay } from '../../lib/analytics.js'
import { totalStock } from '../../lib/pricing.js'
import { inr, fmtDateTime, startOfDay } from '../../lib/format.js'

export default function Dashboard() {
  const { db } = useStore()
  const sales = salesOrders(db.orders)
  const today = inRange(sales, startOfDay())
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
  const month = inRange(sales, monthStart)
  const pending = db.orders.filter((o) => o.status === 'Pending' && ['paid', 'cod'].includes(o.paymentStatus))
  const low = db.settings.inventory.lowStock
  const lowStock = db.products.filter((p) => { const t = totalStock(p); return t > 0 && t <= low })
  const outStock = db.products.filter((p) => totalStock(p) === 0)
  const days = byDay(sales, 14)

  return (
    <div className="animate-fade-up space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-brand-800 to-brand-600 p-5 text-white">
        <div className="text-sm text-brand-100">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <div className="mt-1 text-xl font-bold sm:text-2xl">Welcome back, {db.settings.admin.name} 👋</div>
        <div className="mt-1 text-sm text-brand-100">{pending.length ? `${pending.length} order(s) are waiting to be processed.` : 'All orders are processed. Great job!'}</div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Today's Sales" value={inr(sum(today))} sub={`${today.length} orders today`} tone="green" />
        <StatCard icon={ShoppingBag} label="This Month" value={inr(sum(month))} sub={`${month.length} orders`} />
        <StatCard icon={Clock} label="Pending Orders" value={pending.length} sub="Need processing" tone="amber" />
        <StatCard icon={Users} label="Customers" value={db.users.length} sub="Registered" tone="blue" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Sales – last 14 days" className="lg:col-span-2" action={<Link to="/admin/analytics" className="text-sm font-semibold text-brand-600">Analytics</Link>}>
          <BarChart data={days} />
        </Panel>
        <Panel title="Quick Actions">
          <div className="grid grid-cols-2 gap-2">
            {[
              [Plus, 'Add Product', '/admin/products/new'],
              [Megaphone, 'Festival Banner', '/admin/offers'],
              [Ticket, 'Create Coupon', '/admin/offers?tab=coupons'],
              [FileText, 'Sales Report', '/admin/reports'],
            ].map(([Icon, l, to]) => (
              <Link key={l} to={to} className="flex flex-col items-center gap-2 rounded-xl bg-brand-50 p-3 text-center text-xs font-semibold text-brand-800 transition hover:bg-brand-100">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm"><Icon size={20} /></span>{l}
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Recent Orders" className="lg:col-span-2" bodyClass="" action={<Link to="/admin/orders" className="text-sm font-semibold text-brand-600">View all</Link>}>
          <div className="divide-y divide-slate-100">
            {db.orders.slice(0, 6).map((o) => (
              <Link key={o.id} to={`/admin/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">{o.id} <StatusBadge status={o.status} /></div>
                  <div className="truncate text-xs text-slate-500">{o.customerName} · {fmtDateTime(o.createdAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-slate-900">{inr(o.total)}</div>
                  <PaymentBadge status={o.paymentStatus} />
                </div>
              </Link>
            ))}
          </div>
        </Panel>
        <Panel title="Stock Alerts" bodyClass="" action={<Link to="/admin/inventory" className="text-sm font-semibold text-brand-600">Inventory</Link>}>
          {lowStock.length + outStock.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">All products are well stocked.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {[...outStock, ...lowStock].slice(0, 7).map((p) => {
                const t = totalStock(p)
                return (
                  <Link key={p.id} to={`/admin/products/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                    <div className="h-10 w-8 shrink-0 overflow-hidden rounded-lg"><ProductImage product={p} /></div>
                    <div className="min-w-0 flex-1 truncate text-sm text-slate-700">{p.name}</div>
                    {t === 0 ? <span className="flex items-center gap-1 text-xs font-semibold text-rose-600"><PackageX size={14} />Out</span>
                      : <span className="flex items-center gap-1 text-xs font-semibold text-amber-600"><TriangleAlert size={14} />{t} left</span>}
                    <ChevronRight size={16} className="text-slate-300" />
                  </Link>
                )
              })}
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
