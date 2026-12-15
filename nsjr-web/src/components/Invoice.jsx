import { ProductImage } from './ProductArt.jsx'
import { inr, fmtDate } from '../lib/format.js'
import { PAYMENT_LABEL } from './ui.jsx'

export default function Invoice({ order, settings }) {
  const s = settings.store
  const a = order.address
  return (
    <div className="print-area mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm sm:p-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:justify-between">
        <div>
          <div className="font-display text-2xl font-bold text-brand-900">{s.name}</div>
          <div className="text-xs uppercase tracking-widest text-slate-500">{s.tagline}</div>
          <div className="mt-2 max-w-xs text-xs leading-5 text-slate-600">
            {s.address}{s.address && <br />}{[s.phone, s.email].filter(Boolean).join(' · ')}{s.gstin && <><br />GSTIN: {s.gstin}</>}
          </div>
        </div>
        <div className="sm:text-right">
          <div className="text-xl font-bold text-slate-900">TAX INVOICE</div>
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
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 font-semibold">Item</th>
              <th className="py-2 font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Rate</th>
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
                <td className="py-2.5">{it.qty}</td>
                <td className="py-2.5 text-right">{inr(it.price)}</td>
                <td className="py-2.5 text-right font-medium">{inr(it.price * it.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ml-auto mt-4 max-w-xs space-y-1.5 text-xs">
        <Row label="Subtotal" value={inr(order.subtotal)} />
        {order.couponOff > 0 && <Row label={`Coupon (${order.couponCode})`} value={'− ' + inr(order.couponOff)} />}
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
