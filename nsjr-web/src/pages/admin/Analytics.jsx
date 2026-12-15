import { useMemo, useState } from 'react'
import { IndianRupee, TrendingUp, ShoppingBag, Receipt } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { StatCard, Panel, BarChart, HBar, Tabs } from '../../components/admin.jsx'
import { salesOrders, sum, inRange, byDay, productSales, orderProfit } from '../../lib/analytics.js'
import { stockStatus } from '../../lib/pricing.js'
import { inr, daysAgo, startOfDay } from '../../lib/format.js'

export default function Analytics() {
  const { db, categories } = useStore()
  const [range, setRange] = useState('30')
  const days = Number(range)
  const sales = useMemo(() => inRange(salesOrders(db.orders), startOfDay(daysAgo(days - 1))), [db.orders, days])
  const revenue = sum(sales)
  const profit = sum(sales, orderProfit)
  const chart = byDay(sales, days)
  const top = productSales(sales).slice(0, 6)
  const catMap = {}
  sales.forEach((o) => o.items.forEach((it) => {
    const p = db.products.find((x) => x.id === it.productId)
    const c = categories.find((x) => x.id === p?.categoryId)?.name || 'Other'
    catMap[c] = (catMap[c] || 0) + it.price * it.qty
  }))
  const cats = Object.entries(catMap).sort((a, b) => b[1] - a[1])
  const low = db.settings.inventory.lowStock
  const stock = { in: 0, low: 0, out: 0 }
  db.products.forEach((p) => { stock[stockStatus(p, low)]++ })
  const buyers = new Set(sales.map((o) => o.userId))
  const repeat = [...buyers].filter((u) => sales.filter((o) => o.userId === u).length > 1).length
  const newCustomers = db.users.filter((u) => new Date(u.createdAt) >= daysAgo(days)).length
  const payMix = { online: sales.filter((o) => o.paymentMethod === 'online').length, cod: sales.filter((o) => o.paymentMethod === 'cod').length }

  return (
    <div className="animate-fade-up space-y-4">
      <Tabs tabs={[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']]} value={range} onChange={setRange} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Revenue" value={inr(revenue)} tone="green" />
        <StatCard icon={TrendingUp} label="Profit" value={inr(profit)} sub={revenue ? `${Math.round((profit / revenue) * 100)}% margin` : ''} />
        <StatCard icon={ShoppingBag} label="Orders" value={sales.length} tone="blue" />
        <StatCard icon={Receipt} label="Avg. order value" value={inr(sales.length ? Math.round(revenue / sales.length) : 0)} tone="amber" />
      </div>
      <Panel title="Revenue trend"><BarChart data={chart} height={200} /></Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Best selling products">
          <div className="space-y-3">{top.length ? top.map((p) => <HBar key={p.productId} label={`${p.name} (×${p.qty})`} value={p.revenue} max={top[0].revenue} display={inr(p.revenue)} />) : <p className="text-sm text-slate-500">No sales in this period.</p>}</div>
        </Panel>
        <Panel title="Sales by category">
          <div className="space-y-3">{cats.length ? cats.map(([c, v]) => <HBar key={c} label={c} value={v} max={cats[0][1]} display={inr(v)} color="bg-gold-500" />) : <p className="text-sm text-slate-500">No sales in this period.</p>}</div>
        </Panel>
        <Panel title="Stock analytics">
          <div className="space-y-3">
            <HBar label="In stock" value={stock.in} max={db.products.length} color="bg-emerald-500" />
            <HBar label="Low stock" value={stock.low} max={db.products.length} color="bg-amber-500" />
            <HBar label="Out of stock" value={stock.out} max={db.products.length} color="bg-rose-500" />
          </div>
        </Panel>
        <Panel title="Customers & payments">
          <div className="grid grid-cols-2 gap-3 text-center">
            {[['Buyers', buyers.size], ['Repeat buyers', repeat], ['New signups', newCustomers], ['Online / COD', `${payMix.online} / ${payMix.cod}`]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-slate-50 p-3"><div className="text-xl font-bold text-slate-900">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}
