import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Printer, Share2 } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import Invoice, { ViewToggle } from '../../components/Invoice.jsx'
import { PageHeader, Button } from '../../components/ui.jsx'

export default function InvoicePage() {
  const { id } = useParams()
  const { db, user } = useStore()
  const o = db.orders.find((x) => x.id === id && x.userId === user.id)
  const [view, setView] = useState('')
  if (!o || !o.invoiceNo) return <Navigate to="/orders" replace />
  return (
    <div className="animate-fade-up">
      <div className="no-print">
        <PageHeader title="Invoice" subtitle={o.invoiceNo} right={
          <div className="flex gap-2">
            {navigator.share && <Button variant="outline" size="sm" onClick={() => navigator.share({ title: `Invoice ${o.invoiceNo}`, url: window.location.href }).catch(() => {})}><Share2 size={16} /></Button>}
            <Button size="sm" onClick={() => window.print()}><Printer size={16} /> Download PDF</Button>
          </div>
        } />
        {o.gst && <ViewToggle value={view || db.settings.gst?.billFormat || o.gst.mode} onChange={setView} />}
        <p className="mb-3 text-xs text-slate-500">Tip: choose "Save as PDF" in the print dialog to download.</p>
      </div>
      <Invoice order={o} settings={db.settings} view={view || undefined} />
    </div>
  )
}
