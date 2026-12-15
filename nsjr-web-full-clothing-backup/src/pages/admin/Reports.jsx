import { useMemo, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Button, Field, Input, Select } from '../../components/ui.jsx'
import { salesOrders, inRange, groupPeriods, productSales } from '../../lib/analytics.js'
import { totalStock, stockStatus, effPrice } from '../../lib/pricing.js'
import { inr, fmtDate, toInputDate, daysAgo } from '../../lib/format.js'
import { toCSV, downloadFile } from '../../lib/csv.js'

const REPORTS = {
  daily: 'Daily Sales Report', weekly: 'Weekly Sales Report', monthly: 'Monthly Sales Report', profit: 'Profit Report',
  product: 'Product Sales Report', stock: 'Stock Report', low: 'Low Stock Report', customer: 'Customer Report', order: 'Order Report',
}
const DATED = ['daily', 'weekly', 'monthly', 'profit', 'product', 'customer', 'order']

export default function Reports() {
  const { db, categories } = useStore()
  const [type, setType] = useState('daily')
  const [from, setFrom] = useState(toInputDate(daysAgo(29)))
  const [to, setTo] = useState(toInputDate(new Date()))

  const { columns, rows, totals } = useMemo(() => {
    const range = inRange(salesOrders(db.orders), new Date(from + 'T00:00:00'), new Date(to + 'T23:59:59'))
    const money = (k) => (r) => inr(r[k])
    if (['daily', 'weekly', 'monthly', 'profit'].includes(type)) {
      const g = groupPeriods(range, type === 'profit' ? 'daily' : type)
      const cols = type === 'profit'
        ? [['Date', 'period'], ['Orders', 'orders'], ['Revenue', 'revenue', money('revenue')], ['Coupon discounts', 'discount', money('discount')], ['Profit', 'profit', money('profit')]]
        : [['Period', 'period'], ['Orders', 'orders'], ['Items sold', 'items'], ['Revenue', 'revenue', money('revenue')]]
      return { columns: cols, rows: g, totals: { orders: g.reduce((a, r) => a + r.orders, 0), revenue: g.reduce((a, r) => a + r.revenue, 0), profit: g.reduce((a, r) => a + r.profit, 0) } }
    }
    if (type === 'product') {
      const g = productSales(range)
      return { columns: [['Product', 'name'], ['SKU', 'sku'], ['Qty sold', 'qty'], ['Revenue', 'revenue', money('revenue')], ['Profit', 'profit', money('profit')]], rows: g, totals: { revenue: g.reduce((a, r) => a + r.revenue, 0) } }
    }
    if (type === 'stock' || type === 'low') {
      const low = db.settings.inventory.lowStock
      const list = db.products.filter((p) => type === 'stock' || stockStatus(p, low) !== 'in').map((p) => ({
        name: p.name, sku: p.sku, category: categories.find((c) => c.id === p.categoryId)?.name, stock: totalStock(p), price: effPrice(p), value: totalStock(p) * (p.costPrice || 0),
        status: { in: 'In stock', low: 'Low stock', out: 'Out of stock' }[stockStatus(p, low)],
      }))
      return { columns: [['Product', 'name'], ['SKU', 'sku'], ['Category', 'category'], ['Units', 'stock'], ['Status', 'status'], ['Stock value (cost)', 'value', money('value')]], rows: list, totals: { units: list.reduce((a, r) => a + r.stock, 0), value: list.reduce((a, r) => a + r.value, 0) } }
    }
    if (type === 'customer') {
      const list = db.users.map((u) => { const m = range.filter((o) => o.userId === u.id); return { name: u.name, phone: u.phone, email: u.email, city: u.addresses[0]?.city || '', orders: m.length, spent: m.reduce((a, o) => a + o.total, 0) } }).sort((a, b) => b.spent - a.spent)
      return { columns: [['Customer', 'name'], ['Phone', 'phone'], ['Email', 'email'], ['City', 'city'], ['Orders', 'orders'], ['Spent', 'spent', money('spent')]], rows: list, totals: {} }
    }
    const list = db.orders.filter((o) => { const d = new Date(o.createdAt); return d >= new Date(from + 'T00:00:00') && d <= new Date(to + 'T23:59:59') })
      .map((o) => ({ id: o.id, date: fmtDate(o.createdAt), customer: o.customerName, items: o.items.reduce((a, i) => a + i.qty, 0), total: o.total, payment: o.paymentStatus, status: o.status }))
    return { columns: [['Order', 'id'], ['Date', 'date'], ['Customer', 'customer'], ['Items', 'items'], ['Total', 'total', money('total')], ['Payment', 'payment'], ['Status', 'status']], rows: list, totals: {} }
  }, [type, from, to, db, categories])

  const exportExcel = () => downloadFile(`nsjr-${type}-report-${to}.csv`, toCSV(rows, columns.map(([label, value]) => ({ label, value }))))

  return (
    <div className="animate-fade-up space-y-4">
      <div className="no-print grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
        <Field label="Report"><Select value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(REPORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        {DATED.includes(type) ? (
          <>
            <Field label="From"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To"><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
          </>
        ) : <div className="hidden lg:col-span-2 lg:block" />}
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <Button variant="outline" className="flex-1" onClick={exportExcel}><Download size={16} /> Excel</Button>
          <Button className="flex-1" onClick={() => window.print()}><Printer size={16} /> PDF</Button>
        </div>
      </div>

      <div className="print-area rounded-2xl bg-white ring-1 ring-slate-200/70">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 p-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{REPORTS[type]}</h2>
            <p className="text-xs text-slate-500">{db.settings.store.name} · {DATED.includes(type) ? `${fmtDate(from)} – ${fmtDate(to)}` : `As of ${fmtDate(new Date())}`} · {rows.length} rows</p>
          </div>
          <div className="flex gap-4 text-sm">
            {totals.orders !== undefined && <Total k="Orders" v={totals.orders} />}
            {totals.revenue !== undefined && <Total k="Revenue" v={inr(totals.revenue)} />}
            {totals.profit !== undefined && type === 'profit' && <Total k="Profit" v={inr(totals.profit)} />}
            {totals.units !== undefined && <Total k="Units" v={totals.units} />}
            {totals.value !== undefined && <Total k="Stock value" v={inr(totals.value)} />}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{columns.map(([l]) => <th key={l} className="px-4 py-2.5 font-semibold">{l}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => <tr key={i}>{columns.map(([l, k, fmt]) => <td key={l} className="px-4 py-2.5 text-slate-700">{fmt ? fmt(r) : r[k]}</td>)}</tr>)}
              {!rows.length && <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-slate-500">No data for this period.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

const Total = ({ k, v }) => <div className="text-right"><div className="text-xs text-slate-500">{k}</div><div className="font-bold text-slate-900">{v}</div></div>
