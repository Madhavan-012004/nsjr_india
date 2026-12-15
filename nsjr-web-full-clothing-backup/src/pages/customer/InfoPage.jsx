import { useParams } from 'react-router-dom'
import { useStore } from '../../store/StoreContext.jsx'
import { PageHeader } from '../../components/ui.jsx'

export default function InfoPage() {
  const { page } = useParams()
  const { db } = useStore()
  const s = db.settings.store
  const sh = db.settings.shipping
  const pages = {
    shipping: ['Shipping Policy', [
      `Orders above ₹${sh.freeAbove} ship free. Orders below that carry a flat ₹${sh.flatCharge} shipping charge.`,
      `Delivery time: ${sh.deliveryText}.`,
      'You will receive tracking updates in My Orders once your order is shipped.',
      sh.codEnabled ? 'Cash on Delivery is available on eligible orders.' : 'Cash on Delivery is currently unavailable.',
    ]],
    returns: ['Return & Refund Policy', [
      `Products can be returned within ${sh.returnDays} days of delivery if unused, unwashed and with original tags.`,
      'Innerwear and items bought on clearance sale are not eligible for return for hygiene reasons.',
      'Refunds are processed to the original payment method within 5–7 working days after the return is received.',
      'Size exchanges are available subject to stock.',
    ]],
    terms: ['Terms & Conditions', [
      `By using this website you agree to the terms of ${s.name}.`,
      'Prices and availability may change without notice. Colours may vary slightly due to screen settings.',
      'Orders may be cancelled if payment fails or items become unavailable.',
    ]],
    privacy: ['Privacy Policy', [
      'We collect only the information needed to process your orders: name, contact details and delivery address.',
      'Payment details are processed securely by our payment gateway; we never store your card or UPI details.',
      'We do not sell or share your personal information with third parties for marketing.',
    ]],
    contact: ['Contact Us', [['Phone', s.phone], ['WhatsApp', s.whatsapp], ['Email', s.email], ['Address', s.address], ['Working hours', s.hours]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)],
  }
  const [title, paras] = pages[page] || ['Page not found', ['This page does not exist.']]
  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader title={title} />
      <div className="space-y-3 rounded-2xl bg-white p-5 text-sm leading-6 text-slate-700 ring-1 ring-slate-200/70">
        {paras.map((p) => <p key={p}>{p}</p>)}
        <p className="pt-2 text-xs text-slate-400">Placeholder text – final policies will be updated from the client requirement form.</p>
      </div>
    </div>
  )
}
