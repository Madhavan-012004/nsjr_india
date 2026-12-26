import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Download, ChevronRight, Users } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Button, Input, EmptyState } from '../../components/ui.jsx'
import { salesOrders } from '../../lib/analytics.js'
import { inr, fmtDate, initials } from '../../lib/format.js'
import { toCSV, downloadFile } from '../../lib/csv.js'

export default function Customers() {
  const { db } = useStore()
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const sales = salesOrders(db.orders)
    return db.users.map((u) => {
      const mine = sales.filter((o) => o.userId === u.id)
      return { ...u, orders: mine.length, spent: mine.reduce((a, o) => a + o.total, 0), last: mine[0]?.createdAt, city: u.addresses[0]?.city || '' }
    }).sort((a, b) => b.spent - a.spent)
  }, [db.users, db.orders])
  const list = rows.filter((u) => !q || [u.name, u.email, u.phone, u.city].join(' ').toLowerCase().includes(q.toLowerCase()))

  const exportCSV = () => downloadFile('emerme-customers.csv', toCSV(rows, [
    { label: 'Name', value: 'name' }, { label: 'Email', value: 'email' }, { label: 'Phone', value: 'phone' }, { label: 'City', value: 'city' },
    { label: 'Orders', value: 'orders' }, { label: 'Total Spent', value: 'spent' }, { label: 'Joined', value: (u) => fmtDate(u.createdAt) },
  ]))

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone or city" className="pl-10" />
        </div>
        <Button variant="outline" onClick={exportCSV}><Download size={18} /><span className="hidden sm:inline">Export</span></Button>
      </div>
      {!list.length ? <EmptyState icon={Users} title="No customers found" /> : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          {list.map((u) => (
            <Link key={u.id} to={`/admin/customers/${u.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">{initials(u.name)}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900">{u.name}</div>
                <div className="truncate text-xs text-slate-500">{[u.phone, u.email].filter(Boolean).join(' · ')}</div>
              </div>
              <div className="text-right text-sm">
                <div className="font-semibold text-slate-900">{inr(u.spent)}</div>
                <div className="text-xs text-slate-500">{u.orders} orders</div>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
