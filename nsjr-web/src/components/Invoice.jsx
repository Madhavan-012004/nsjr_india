import { ProductImage } from './ProductArt.jsx'
import { inr, fmtDate } from '../lib/format.js'
import { PAYMENT_LABEL } from './ui.jsx'
import { stateCode } from '../lib/gst.js'

export default function Invoice({ order, settings, view }) {
  const s = settings.store
  const a = order.address
  const g = order.gst || null // null = this order was placed without GST
  const fmt = g ? (view || settings.gst?.billFormat || g.mode) : 'inclusive'
  const excl = g && fmt === 'exclusive'
  const sameState = g && (s.state || '').trim().toLowerCase() === (a.state || '').trim().toLowerCase()
  const showHsn = g && settings.gst?.showHsn
  const goods = order.total - order.shipping - order.codCharge // item total after coupon, with GST
  const grossSub = g ? order.items.reduce((a, it) => a + (g.mode === 'inclusive' ? it.price : it.price * (1 + (Number(it.gstRate) || 0) / 100)) * it.qty, 0) : 0
  // Unit rate shown on the bill, in the chosen layout
  const unit = (it) => {
    if (!g) return it.price
    const r = Number(it.gstRate) || 0
    if (g.mode === 'inclusive') return excl ? (it.price * 100) / (100 + r) : it.price
    return excl ? it.price : it.price * (1 + r / 100)
  }
  return (
    <div className="print-area mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm sm:p-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:justify-between">
        <div>
          <div className="font-display text-2xl font-bold text-brand-900">{s.name}</div>
          <div className="text-xs uppercase tracking-widest text-slate-500">{s.tagline}</div>
          <div className="mt-2 max-w-xs text-xs leading-5 text-slate-600">
            {s.address}{s.address && <br />}{[s.phone, s.email].filter(Boolean).join(' · ')}{g && s.gstin && <><br />GSTIN: {s.gstin}</>}{g && s.state && <><br />State: {s.state}{stateCode(s.state) ? ` (${stateCode(s.state)})` : ''}</>}
          </div>
        </div>
        <div className="sm:text-right">
          <div className="text-xl font-bold text-slate-900">{g ? 'TAX INVOICE' : 'INVOICE'}</div>
          <div className="mt-1 text-xs text-slate-600">
            Invoice No: <b>{order.invoiceNo || '—'}</b><br />
            Order ID: <b>{order.id}</b><br />
            Date: {fmtDate(order.createdAt)}<br />
            Payment: {(PAYMENT_LABEL[order.paymentStatus] || [order.paymentStatus])[0]}
            {order.transactionId && <><br />Txn: {order.transactionId}</>}
          </div>
        </div>
      </div>
      <div className="grid gap-4 border-b border-slate-200 py-5 sm:grid-cols-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bill & Ship To</div>
          <div className="mt-1 font-semibold text-slate-900">{a.name}</div>
          <div className="text-xs leading-5 text-slate-600">
            {a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} – {a.pincode}<br />Phone: {a.phone}
          </div>
        </div>
        <div className="sm:text-right">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer</div>
          <div className="mt-1 text-xs leading-5 text-slate-600">{order.customerName}<br />{order.customerEmail}<br />{order.customerPhone}</div>
          {g && <div className="mt-2 text-xs leading-5 text-slate-600">Place of supply: <b>{a.state}{stateCode(a.state) ? ` (${stateCode(a.state)})` : ''}</b><br />{sameState ? 'Within the state: CGST + SGST' : 'Between states: IGST'}</div>}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 font-semibold">Item</th>
              {showHsn && <th className="py-2 font-semibold">HSN</th>}
              <th className="py-2 font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">{excl ? 'Rate (excl. GST)' : g ? 'Rate (incl. GST)' : 'Rate'}</th>
              {g && <th className="py-2 text-right font-semibold">GST %</th>}
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((it, i) => (
              <tr key={i} className="border-b border-slate-100">
                <td className="py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-10 w-8 shrink-0 overflow-hidden rounded no-print"><ProductImage image={it.image || undefined} art={it.art} color={it.colorHex} /></div>
                    <div>
                      <div className="font-medium text-slate-800">{it.name}</div>
                      <div className="text-slate-500">{it.sku} · Size {it.size} · {it.color}</div>
                    </div>
                  </div>
                </td>
                {showHsn && <td className="py-2.5">{it.hsn || '—'}</td>}
                <td className="py-2.5">{it.qty}</td>
                <td className="py-2.5 text-right">{inr(unit(it))}</td>
                {g && <td className="py-2.5 text-right">{it.gstRate}%</td>}
                <td className="py-2.5 text-right font-medium">{inr(unit(it) * it.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ml-auto mt-4 max-w-xs space-y-1.5 text-xs">
        {g ? (
          <>
            <Row label={excl ? 'Subtotal (excl. GST)' : 'Subtotal (incl. GST)'} value={inr(excl ? g.netSubtotal : grossSub)} />
            {order.couponOff > 0 && <Row label={`Coupon (${order.couponCode})`} value={'− ' + inr(excl ? g.netDiscount : Math.max(0, grossSub - goods))} />}
            {excl && <Row label="Taxable value" value={inr(g.taxable)} />}
            {g.rows.map((r) => (
              sameState ? (
                <div key={r.rate}>
                  <Row label={`${excl ? '' : 'incl. '}CGST @ ${r.rate / 2}%`} value={inr(r.tax / 2)} />
                  <Row label={`${excl ? '' : 'incl. '}SGST @ ${r.rate / 2}%`} value={inr(r.tax / 2)} />
                </div>
              ) : <Row key={r.rate} label={`${excl ? '' : 'incl. '}IGST @ ${r.rate}%`} value={inr(r.tax)} />
            ))}
          </>
        ) : (
          <>
            <Row label="Subtotal" value={inr(order.subtotal)} />
            {order.couponOff > 0 && <Row label={`Coupon (${order.couponCode})`} value={'− ' + inr(order.couponOff)} />}
          </>
        )}
        <Row label="Shipping" value={order.shipping ? inr(order.shipping) : 'Free'} />
        {order.codCharge > 0 && <Row label="COD charge" value={inr(order.codCharge)} />}
        <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
          <span>Grand Total</span><span>{inr(order.total)}</span>
        </div>
      </div>
      <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-500">{settings.invoice.note} Thank you for shopping with {s.name}!</p>
    </div>
  )
}

const Row = ({ label, value }) => (
  <div className="flex justify-between text-slate-600"><span>{label}</span><span className="font-medium text-slate-800">{value}</span></div>
)

/** Switch between the two bill layouts: rate including GST, or rate excluding GST with GST lines. */
export function ViewToggle({ value, onChange }) {
  return (
    <div className="mb-3 inline-flex rounded-full bg-slate-100 p-1 text-xs font-semibold" role="group" aria-label="Invoice layout">
      {[['inclusive', 'Including GST'], ['exclusive', 'Excluding GST']].map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}
          className={`rounded-full px-3 py-1.5 transition ${value === k ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500'}`}>{l}</button>
      ))}
    </div>
  )
}
