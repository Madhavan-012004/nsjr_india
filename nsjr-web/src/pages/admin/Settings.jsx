import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Percent, Building2, Truck, Boxes, CreditCard, Receipt, Lock, Database, Download, RotateCcw, Megaphone } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel } from '../../components/admin.jsx'
import { Button, Field, Input, Select, Textarea, Toggle, ConfirmSheet } from '../../components/ui.jsx'
import { downloadFile } from '../../lib/csv.js'
import { INDIAN_STATES, RATE_SLABS, gstinProblem, halfRate, stateCode, taxSplit } from '../../lib/gst.js'
import { inr } from '../../lib/format.js'
import { cx } from '../../components/ui.jsx'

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
  const { db, resetDemoData } = useStore()
  const { toast } = useToast()
  const [reset, setReset] = useState(false)

  return (
    <div className="animate-fade-up space-y-4">
      <Section icon={Building2} title="Company Details" section="store" fields={[
        ['name', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp number'],
        ['email', 'Email', 'email'], ['hours', 'Working hours'], ['instagram', 'Instagram URL'],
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
      <GstPanel />
      <Section icon={Receipt} title="Invoice" section="invoice" fields={[
        ['prefix', 'Invoice number prefix'], ['note', 'Invoice footer note', 'textarea'],
      ]} />

      <Panel title={<span className="flex items-center gap-2"><Lock size={18} className="text-brand-600" />Account & Security</span>}>
        <p className="text-sm text-slate-600">Admin ID: <b className="break-all">{db.settings.admin.email}</b></p>
        <p className="mt-2 text-xs text-slate-500">The password is not stored in the app. To change it, edit <code>ADMIN_PASSWORD</code> in the server's <code>.env</code> file and restart the server.</p>
      </Panel>

      <Panel title={<span className="flex items-center gap-2"><Database size={18} className="text-brand-600" />Data</span>}>
        <p className="text-sm text-slate-600">This local build stores all data in this browser. Download a backup before clearing browser data.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => downloadFile(`emerme-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(db, null, 2), 'application/json')}><Download size={16} /> Download backup</Button>
          <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setReset(true)}><RotateCcw size={16} /> Clear all data</Button>
        </div>
      </Panel>
      <ConfirmSheet open={reset} onClose={() => setReset(false)} danger confirmText="Clear everything" title="Clear all store data?"
        text="All products, orders, customer profiles, banners, coupons and settings in this browser will be permanently removed. Login accounts on the server are kept. This cannot be undone."
        onConfirm={() => { resetDemoData(); toast('Store data cleared', 'info'); setTimeout(() => window.location.reload(), 400) }} />
    </div>
  )
}

const Row = ({ label, value, strong }) => (
  <div className={cx('flex justify-between gap-3', strong && 'border-t border-slate-200 pt-1.5 font-semibold text-slate-900')}><span className="text-slate-600">{label}</span><span className="tabular-nums">{value}</span></div>
)

/** GST: registration (GSTIN and state), the rate and how CGST / SGST / IGST are worked out, with a live example of the bill. */
function GstPanel() {
  const { db, saveSettings } = useStore()
  const { toast } = useToast()
  const [g, setG] = useState({ ...db.settings.gst })
  const [store, setStore] = useState({ gstin: db.settings.store.gstin || '', state: db.settings.store.state || '' })
  const dirty = JSON.stringify(g) !== JSON.stringify(db.settings.gst) || store.gstin !== (db.settings.store.gstin || '') || store.state !== (db.settings.store.state || '')
  const problem = gstinProblem(store.gstin, store.state)
  const rate = Number(g.rate) || 0
  const code = stateCode(store.state)
  const inc = g.priceMode !== 'exclusive'
  const ex = taxSplit(1000, rate, inc ? 'inclusive' : 'exclusive')
  const set = (patch) => setG((x) => ({ ...x, ...patch }))
  const save = () => {
    if (g.enabled && problem) return toast(problem, 'error')
    if (g.enabled && !store.state) return toast('Choose the state your business is registered in', 'error')
    saveSettings('gst', { ...g, rate })
    saveSettings('store', { ...db.settings.store, gstin: store.gstin.trim().toUpperCase(), state: store.state })
    toast('GST settings saved')
  }
  const off = !g.enabled

  return (
    <Panel title={<span className="flex items-center gap-2"><Percent size={18} className="text-brand-600" />GST</span>}
      action={<Button size="sm" disabled={!dirty} onClick={save}>Save</Button>}>
      <div className="space-y-6">
        {/* On / off */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
          <div>
            <div className="text-sm font-semibold text-slate-900">Charge GST</div>
            <div className="text-xs text-slate-500">Off = a normal shop with no tax on prices, carts or invoices.</div>
          </div>
          <Toggle checked={!!g.enabled} onChange={(x) => set({ enabled: x })} label="Enable GST" />
        </div>

        <div className={cx('space-y-6 transition', off && 'pointer-events-none opacity-50')}>
          {/* Registration */}
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Registration</h4>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="GSTIN" hint="Printed on every tax invoice.">
                <Input value={store.gstin} maxLength={15} placeholder="33ABCDE1234F1Z5" className="font-mono uppercase" onChange={(e) => setStore({ ...store, gstin: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '') })} />
              </Field>
              <Field label="State of registration (place of supply)" hint="Decides CGST + SGST or IGST on each order.">
                <Select value={store.state} onChange={(e) => setStore({ ...store, state: e.target.value })}>
                  <option value="">Choose a state</option>
                  {INDIAN_STATES.map(([n, c]) => <option key={n} value={n}>{n} ({c})</option>)}
                </Select>
              </Field>
            </div>
            {store.gstin && problem ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600"><AlertTriangle size={14} /> {problem}</p>
            ) : store.gstin ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-600"><CheckCircle2 size={14} /> GSTIN looks valid{code ? ` and matches ${store.state}` : ''}.</p>
            ) : g.enabled ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-600"><AlertTriangle size={14} /> Add your GSTIN. A tax invoice needs it.</p>
            ) : null}
          </section>

          {/* Rate */}
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Default rate</h4>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {RATE_SLABS.map((r) => (
                <button key={r} type="button" onClick={() => set({ rate: r })} className={cx('h-10 min-w-16 rounded-xl border px-4 text-sm font-semibold transition', rate === r ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>{r}%</button>
              ))}
              <div className="flex items-center gap-2 pl-2">
                <span className="text-xs text-slate-500">Other</span>
                <Input type="number" min={0} max={40} step="0.5" value={g.rate ?? ''} onChange={(e) => set({ rate: e.target.value === '' ? '' : Number(e.target.value) })} className="!w-24" />
                <span className="text-sm text-slate-500">%</span>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">Used for every product without its own rate. Set a different rate for one product in Products → GST rate (apparel is often 5% up to ₹1,000 and 12% above).</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-xs font-semibold text-slate-700">Customer in {store.state || 'your state'}</div>
                <div className="mt-1.5 flex gap-2 text-sm"><span className="rounded-md bg-brand-50 px-2 py-1 font-semibold text-brand-800">CGST {halfRate(rate)}%</span><span className="rounded-md bg-brand-50 px-2 py-1 font-semibold text-brand-800">SGST {halfRate(rate)}%</span></div>
                <div className="mt-1.5 text-[11px] text-slate-500">Central and State GST, each half of {rate}%.</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-xs font-semibold text-slate-700">Customer in another state</div>
                <div className="mt-1.5 flex gap-2 text-sm"><span className="rounded-md bg-amber-50 px-2 py-1 font-semibold text-amber-800">IGST {rate}%</span></div>
                <div className="mt-1.5 text-[11px] text-slate-500">Integrated GST on the full rate.</div>
              </div>
            </div>
          </section>

          {/* Pricing */}
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Prices you enter in Products</h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[['inclusive', 'Including GST', 'GST is inside the price. The customer pays exactly the price shown.'], ['exclusive', 'Excluding GST', 'GST is added on top of the price at the cart.']].map(([k, t, d]) => (
                <button key={k} type="button" onClick={() => set({ priceMode: k })} className={cx('rounded-xl border-2 p-3 text-left transition', g.priceMode === k || (!g.priceMode && k === 'inclusive') ? 'border-brand-700 bg-brand-50/50' : 'border-slate-200 hover:bg-slate-50')}>
                  <div className="text-sm font-semibold text-slate-900">{t}</div>
                  <div className="text-xs text-slate-500">{d}</div>
                  <div className="mt-2 text-xs text-slate-600">A ₹1,000 price → customer pays <b>{inr(taxSplit(1000, rate, k).total)}</b></div>
                </button>
              ))}
            </div>
          </section>

          {/* Invoice */}
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Invoice</h4>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="Invoice layout" hint="You and your customers can switch this on each invoice.">
                <Select value={g.billFormat || 'inclusive'} onChange={(e) => set({ billFormat: e.target.value })}>
                  <option value="inclusive">Including GST (rate shown with GST)</option>
                  <option value="exclusive">Excluding GST (rate + tax lines)</option>
                </Select>
              </Field>
              <Field label="Show HSN code on invoice" hint="Set each product's HSN code in Products.">
                <div className="flex h-11 items-center"><Toggle checked={!!g.showHsn} onChange={(x) => set({ showHsn: x })} label="Show HSN code" /></div>
              </Field>
            </div>
          </section>

          {/* Live example */}
          <section className="rounded-xl border border-dashed border-slate-300 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">How a ₹1,000 item will be billed</h4>
            <div className="mt-3 grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5 text-xs">
                <div className="mb-2 text-sm font-semibold text-slate-800">Within {store.state || 'your state'}</div>
                <Row label="Taxable value" value={inr(ex.taxable)} />
                <Row label={`CGST @ ${halfRate(rate)}%`} value={inr(ex.half)} />
                <Row label={`SGST @ ${halfRate(rate)}%`} value={inr(ex.half)} />
                <Row label="Item total" value={inr(ex.total)} strong />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="mb-2 text-sm font-semibold text-slate-800">To another state</div>
                <Row label="Taxable value" value={inr(ex.taxable)} />
                <Row label={`IGST @ ${rate}%`} value={inr(ex.tax)} />
                <Row label="Item total" value={inr(ex.total)} strong />
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">The bill picks CGST + SGST or IGST by comparing your state with the customer's delivery state. GST is worked out on the product price after any coupon; shipping and COD charges are not taxed.</p>
          </section>
        </div>
      </div>
    </Panel>
  )
}
