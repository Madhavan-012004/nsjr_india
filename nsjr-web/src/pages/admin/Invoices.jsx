import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Search, Printer, ArrowLeft, Share2, Receipt } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import Invoice, { ViewToggle } from '../../components/Invoice.jsx'
import { Button, Input, PaymentBadge, EmptyState } from '../../components/ui.jsx'
import { inr, fmtDate } from '../../lib/format.js'

export default function Invoices() {
  const { id } = useParams()
  const { db } = useStore()
  const { toast } = useToast()
  const [q, setQ] = useState('')
  const [view, setView] = useState('')

  if (id) {
    const o = db.orders.find((x) => x.id === id)
    if (!o || !o.invoiceNo) return <EmptyState title="Invoice not found" action={<Button as={Link} to="/admin/invoices">Back</Button>} />
    const share = async () => {
      const text = `Invoice ${o.invoiceNo} for order ${o.id} – ${inr(o.total)}. Thank you for shopping with ${db.settings.store.name}!`
      if (navigator.share) navigator.share({ title: o.invoiceNo, text }).catch(() => {})
      else window.open(`https://wa.me/91${o.customerPhone}?text=${encodeURIComponent(text)}`, '_blank')
    }
    return (
      <div className="animate-fade-up space-y-4">
        <div className="no-print flex items-center gap-2">
          <Link to="/admin/invoices" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white"><ArrowLeft size={20} /></Link>
          <h2 className="flex-1 text-lg font-bold text-slate-900">{o.invoiceNo}</h2>
          <Button variant="outline" size="sm" onClick={share}><Share2 size={16} /> Share</Button>
          <Button size="sm" onClick={() => { toast('Choose "Save as PDF" to download', 'info'); setTimeout(() => window.print(), 300) }}><Printer size={16} /> Download PDF</Button>
        </div>
        {o.gst && <div className="no-print"><ViewToggle value={view || db.settings.gst?.billFormat || o.gst.mode} onChange={setView} /></div>}
        <Invoice order={o} settings={db.settings} view={view || undefined} />
      </div>
    )
  }

  const list = db.orders.filter((o) => o.invoiceNo && (!q || [o.invoiceNo, o.id, o.customerName].join(' ').toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="animate-fade-up space-y-4">
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search invoice no., order or customer" className="pl-10" />
      </div>
      {!list.length ? <EmptyState icon={Receipt} title="No invoices yet" text="Invoices are created automatically when an order is confirmed." /> : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          {list.map((o) => (
            <Link key={o.id} to={`/admin/invoices/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Receipt size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900">{o.invoiceNo}</div>
                <div className="truncate text-xs text-slate-500">{o.id} · {o.customerName} · {fmtDate(o.createdAt)}</div>
              </div>
              <div className="text-right"><div className="text-sm font-semibold">{inr(o.total)}</div><PaymentBadge status={o.paymentStatus} /></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
