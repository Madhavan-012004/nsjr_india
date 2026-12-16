import { useState } from 'react'
import { Percent, Building2, Truck, Boxes, CreditCard, Receipt, Lock, Database, Download, RotateCcw, Megaphone } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel } from '../../components/admin.jsx'
import { Button, Field, Input, Select, Textarea, Toggle, ConfirmSheet } from '../../components/ui.jsx'
import { downloadFile } from '../../lib/csv.js'

function Section({ icon: Icon, title, section, fields, extra }) {
  const { db, saveSettings } = useStore()
  const { toast } = useToast()
  const [v, setV] = useState(db.settings[section])
  const dirty = JSON.stringify(v) !== JSON.stringify(db.settings[section])
  return (
    <Panel title={<span className="flex items-center gap-2"><Icon size={18} className="text-brand-600" />{title}</span>}
      action={<Button size="sm" disabled={!dirty} onClick={() => { saveSettings(section, v); toast(`${title} saved`) }}>Save</Button>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label, type = 'text', opts]) => (
          <Field key={key} label={label} className={type === 'textarea' ? 'sm:col-span-2' : ''} hint={opts?.hint}>
            {type === 'toggle' ? (
              <div className="flex h-11 items-center"><Toggle checked={!!v[key]} onChange={(x) => setV({ ...v, [key]: x })} label={label} /></div>
            ) : type === 'select' ? (
              <Select value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })}>{opts.options.map(([val, l]) => <option key={val} value={val}>{l}</option>)}</Select>
            ) : type === 'textarea' ? (
              <Textarea rows={2} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} />
            ) : (
              <Input type={type} value={v[key] ?? ''} onChange={(e) => setV({ ...v, [key]: type === 'number' ? Number(e.target.value) : e.target.value })} />
            )}
          </Field>
        ))}
      </div>
      {extra}
    </Panel>
  )
}

export default function Settings() {
  const { db, changeAdminPassword, resetDemoData } = useStore()
  const { toast } = useToast()
  const [pw, setPw] = useState({ old: '', next: '', confirm: '' })
  const [reset, setReset] = useState(false)

  const savePw = () => {
    if (pw.next.length < 8) return toast('New password must be at least 8 characters', 'error')
    if (pw.next !== pw.confirm) return toast('Passwords do not match', 'error')
    const r = changeAdminPassword(pw.old, pw.next)
    toast(r.ok ? 'Admin password changed' : r.error, r.ok ? 'success' : 'error')
    if (r.ok) setPw({ old: '', next: '', confirm: '' })
  }

  return (
    <div className="animate-fade-up space-y-4">
      <Section icon={Building2} title="Company Details" section="store" fields={[
        ['name', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp number'],
        ['email', 'Email', 'email'], ['hours', 'Working hours'], ['gstin', 'GSTIN'], ['state', 'State (for CGST/SGST or IGST)'], ['instagram', 'Instagram URL'],
        ['address', 'Business address', 'textarea'],
      ]} />
      <Section icon={Truck} title="Shipping & Delivery" section="shipping" fields={[
        ['freeAbove', 'Free shipping above (₹)', 'number'], ['flatCharge', 'Flat shipping charge (₹)', 'number'],
        ['codEnabled', 'Cash on Delivery', 'toggle'], ['codCharge', 'COD charge (₹)', 'number'],
        ['returnDays', 'Return period (days)', 'number'], ['deliveryText', 'Expected delivery time'],
      ]} />
      <Section icon={Boxes} title="Inventory" section="inventory" fields={[
        ['lowStock', 'Low stock alert quantity', 'number'],
        ['outOfStock', 'When a product is out of stock', 'select', { options: [['show', 'Show as "Out of stock"'], ['hide', 'Hide product']] }],
        ['maxImages', 'Maximum images per product', 'number'],
      ]} />
      <Section icon={Megaphone} title="Festival Campaigns" section="campaigns" fields={[
        ['singleActive', 'Only one campaign active at a time', 'toggle'],
      ]} />
      <Section icon={CreditCard} title="Payment Gateway" section="payment" fields={[
        ['gateway', 'Gateway', 'select', { options: [['Razorpay', 'Razorpay']] }],
        ['mode', 'Mode', 'select', { options: [['test', 'Test mode'], ['live', 'Live mode']] }],
        ['keyId', 'Razorpay Key ID (public)', 'text', { hint: 'Starts with rzp_test_ or rzp_live_' }],
      ]} extra={
        <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><Lock size={16} className="shrink-0" />The Razorpay <b>Key Secret</b> is never stored in the browser. It will be configured securely on the server during deployment.</p>
      } />
      <Section icon={Percent} title="GST" section="gst" fields={[
        ['enabled', 'Enable GST', 'toggle', { hint: 'Off = a normal shop with no tax on prices, carts or invoices' }],
        ['rate', 'Default GST rate (%)', 'number', { hint: 'Used for every product without its own rate' }],
        ['priceMode', 'Prices in Products are…', 'select', { options: [['inclusive', 'Including GST (GST is inside the price)'], ['exclusive', 'Excluding GST (GST is added on top)']], hint: 'Decides what the customer pays' }],
        ['billFormat', 'Invoice layout', 'select', { options: [['inclusive', 'Including GST (rate shown with GST)'], ['exclusive', 'Excluding GST (rate + GST lines)']], hint: 'Customers and you can switch this on each invoice' }],
        ['showHsn', 'Show HSN code on invoice', 'toggle'],
      ]} extra={<p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Set a different rate for a single product in Products → GST rate. Add your GSTIN and state under Company Details. GST is worked out on the product price after any coupon; shipping and COD charges are not taxed.</p>} />
      <Section icon={Receipt} title="Invoice" section="invoice" fields={[
        ['prefix', 'Invoice number prefix'], ['note', 'Invoice footer note', 'textarea'],
      ]} />

      <Panel title={<span className="flex items-center gap-2"><Lock size={18} className="text-brand-600" />Account & Security</span>}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password"><Input type="password" autoComplete="current-password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} /></Field>
          <Field label="New password"><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label="Confirm new password"><Input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">Admin email: {db.settings.admin.email}</span>
          <Button size="sm" disabled={!pw.old || !pw.next} onClick={savePw}>Change Password</Button>
        </div>
      </Panel>

      <Panel title={<span className="flex items-center gap-2"><Database size={18} className="text-brand-600" />Data</span>}>
        <p className="text-sm text-slate-600">This local build stores all data in this browser. Download a backup before clearing browser data.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => downloadFile(`nsjr-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(db, null, 2), 'application/json')}><Download size={16} /> Download backup</Button>
          <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setReset(true)}><RotateCcw size={16} /> Clear all data</Button>
        </div>
      </Panel>
      <ConfirmSheet open={reset} onClose={() => setReset(false)} danger confirmText="Clear everything" title="Clear all store data?"
        text="All products, orders, customer profiles, banners, coupons and settings in this browser will be permanently removed. Login accounts on the server are kept. This cannot be undone."
        onConfirm={() => { resetDemoData(); toast('Store data cleared', 'info'); setTimeout(() => window.location.reload(), 400) }} />
    </div>
  )
}
