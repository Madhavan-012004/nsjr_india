import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Upload, Boxes, TriangleAlert, PackageX, ChevronDown, Search, FileDown } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { StatCard, Tabs } from '../../components/admin.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { Button, Input, Badge, cx } from '../../components/ui.jsx'
import { stockKey, totalStock, stockStatus } from '../../lib/pricing.js'
import { toCSV, downloadFile, parseCSV } from '../../lib/csv.js'

export default function Inventory() {
  const { db, setStock, importStock } = useStore()
  const { toast } = useToast()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const fileRef = useRef(null)
  const low = db.settings.inventory.lowStock

  const counts = useMemo(() => ({
    all: db.products.length,
    low: db.products.filter((p) => stockStatus(p, low) === 'low').length,
    out: db.products.filter((p) => stockStatus(p, low) === 'out').length,
  }), [db.products, low])
  const units = db.products.reduce((a, p) => a + totalStock(p), 0)

  const list = db.products.filter((p) => (tab === 'all' || stockStatus(p, low) === tab) && (!q || p.name.toLowerCase().includes(q.toLowerCase()) || p.sku.toLowerCase().includes(q.toLowerCase())))

  const rows = () => db.products.flatMap((p) => p.sizes.flatMap((s) => p.colors.map((c) => ({ sku: p.sku, product: p.name, size: s, color: c.name, quantity: p.stock[stockKey(s, c.name)] || 0 }))))
  const cols = [{ label: 'sku', value: 'sku' }, { label: 'product', value: 'product' }, { label: 'size', value: 'size' }, { label: 'color', value: 'color' }, { label: 'quantity', value: 'quantity' }]
  const exportCSV = () => downloadFile(`emerme-stock-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows(), cols))
  const onImport = async (file) => {
    if (!file) return
    try {
      const data = parseCSV(await file.text())
      if (!data.length || !('sku' in data[0])) return toast('CSV must have columns: sku, size, color, quantity', 'error')
      const r = importStock(data)
      toast(`${r.updated} stock rows updated${r.skipped.length ? `, ${r.skipped.length} skipped (rows ${r.skipped.slice(0, 5).join(', ')}${r.skipped.length > 5 ? '…' : ''})` : ''}`, r.updated ? 'success' : 'error')
    } catch { toast('Could not read the file', 'error') } finally { fileRef.current.value = '' }
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Boxes} label="Total units" value={units.toLocaleString('en-IN')} />
        <StatCard icon={Boxes} label="Products" value={counts.all} tone="blue" />
        <StatCard icon={TriangleAlert} label="Low stock" value={counts.low} sub={`≤ ${low} units`} tone="amber" />
        <StatCard icon={PackageX} label="Out of stock" value={counts.out} tone="red" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Tabs tabs={[['all', 'All', counts.all], ['low', 'Low stock', counts.low], ['out', 'Out of stock', counts.out]]} value={tab} onChange={setTab} />
        <div className="relative lg:ml-auto lg:w-64">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product / SKU" className="pl-10" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" size="sm" onClick={() => downloadFile('emerme-stock-template.csv', toCSV(rows().slice(0, 3), cols))}><FileDown size={16} /> Template</Button>
          <Button variant="outline" size="sm" onClick={() => fileRef.current.click()}><Upload size={16} /> Import</Button>
          <Button variant="outline" size="sm" onClick={exportCSV}><Download size={16} /> Export</Button>
        </div>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => onImport(e.target.files[0])} />
      </div>

      <div className="space-y-2">
        {list.map((p) => {
          const st = stockStatus(p, low)
          const isOpen = open === p.id
          return (
            <div key={p.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
              <button onClick={() => setOpen(isOpen ? null : p.id)} className="flex w-full items-center gap-3 p-3 text-left" aria-expanded={isOpen}>
                <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg"><ProductImage product={p} /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.sku} · {p.sizes.length} sizes × {p.colors.length} colours</div>
                </div>
                <Badge color={st === 'out' ? 'red' : st === 'low' ? 'amber' : 'green'}>{totalStock(p)} units</Badge>
                <ChevronDown size={18} className={cx('shrink-0 text-slate-400 transition', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 p-3">
                  <div className="overflow-x-auto">
                    <table className="text-sm">
                      <thead><tr><th className="pr-3 text-left text-xs text-slate-500">Size</th>{p.colors.map((c) => <th key={c.name} className="px-1 pb-1 text-xs font-medium text-slate-600"><span className="flex items-center justify-center gap-1"><span className="h-3 w-3 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}</span></th>)}</tr></thead>
                      <tbody>
                        {p.sizes.map((s) => (
                          <tr key={s}>
                            <td className="py-1 pr-3 font-semibold text-slate-700">{s}</td>
                            {p.colors.map((c) => {
                              const v = p.stock[stockKey(s, c.name)] || 0
                              return (
                                <td key={c.name} className="px-1 py-1">
                                  <input type="number" min="0" inputMode="numeric" aria-label={`Stock ${s} ${c.name}`} defaultValue={v} key={v}
                                    onBlur={(e) => { const n = Math.max(0, parseInt(e.target.value || '0', 10) || 0); if (n !== v) { setStock(p.id, stockKey(s, c.name), n); toast('Stock updated') } }}
                                    className={cx('h-10 w-16 rounded-lg border text-center outline-none focus:ring-2 focus:ring-brand-100', v === 0 ? 'border-rose-200 bg-rose-50' : v <= 3 ? 'border-amber-200 bg-amber-50' : 'border-slate-200')} />
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-slate-500"><span>Changes save when you leave a box.</span><Link to={`/admin/products/${p.id}`} className="font-semibold text-brand-600">Edit product</Link></div>
                </div>
              )}
            </div>
          )
        })}
        {!list.length && <p className="py-10 text-center text-sm text-slate-500">No products in this view.</p>}
      </div>
    </div>
  )
}
