import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Star, Package } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { Button, Input, Select, Toggle, Badge, ConfirmSheet, EmptyState } from '../../components/ui.jsx'
import { effPrice, totalStock, stockStatus } from '../../lib/pricing.js'
import { inr } from '../../lib/format.js'

export default function Products() {
  const { db, categories, deleteProduct, toggleProduct } = useStore()
  const { toast } = useToast()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')
  const [del, setDel] = useState(null)
  const low = db.settings.inventory.lowStock

  const list = useMemo(() => db.products.filter((p) => {
    const t = q.trim().toLowerCase()
    if (t && !(p.name.toLowerCase().includes(t) || p.sku.toLowerCase().includes(t))) return false
    if (cat && p.categoryId !== cat) return false
    if (status === 'active' && !p.active) return false
    if (status === 'inactive' && p.active) return false
    if (status === 'low' && stockStatus(p, low) !== 'low') return false
    if (status === 'out' && stockStatus(p, low) !== 'out') return false
    return true
  }), [db.products, q, cat, status, low])

  const catName = (id) => categories.find((c) => c.id === id)?.name || '—'
  const stockBadge = (p) => {
    const s = stockStatus(p, low)
    return <Badge color={s === 'out' ? 'red' : s === 'low' ? 'amber' : 'green'}>{s === 'out' ? 'Out of stock' : `${totalStock(p)} in stock`}</Badge>
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search by name or SKU" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select value={cat} onChange={(e) => setCat(e.target.value)} className="sm:w-44"><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-36">
            <option value="">All status</option><option value="active">Active</option><option value="inactive">Hidden</option><option value="low">Low stock</option><option value="out">Out of stock</option>
          </Select>
        </div>
        <Button as={Link} to="/admin/products/new"><Plus size={18} /> Add Product</Button>
      </div>
      <p className="text-sm text-slate-500">{list.length} of {db.products.length} products</p>

      {list.length === 0 ? <EmptyState icon={Package} title="No products found" text="Try a different search or add a new product." /> : (
        <>
          {/* Mobile cards */}
          <div className="space-y-2 md:hidden">
            {list.map((p) => (
              <div key={p.id} className="flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200/70">
                <Link to={`/admin/products/${p.id}`} className="h-20 w-16 shrink-0 overflow-hidden rounded-xl"><ProductImage product={p} /></Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/products/${p.id}`} className="line-clamp-1 text-sm font-semibold text-slate-900">{p.name}</Link>
                  <div className="text-xs text-slate-500">{p.sku} · {catName(p.categoryId)}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm"><b>{inr(effPrice(p))}</b> {stockBadge(p)}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-600"><Toggle checked={p.active} onChange={() => toggleProduct(p.id, 'active')} label="Active" />{p.active ? 'Visible' : 'Hidden'}</label>
                    <div className="flex">
                      <Link to={`/admin/products/${p.id}`} aria-label="Edit" className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Pencil size={16} /></Link>
                      <button aria-label="Delete" onClick={() => setDel(p)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Featured</th><th className="px-4 py-3">Active</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5">
                      <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg"><ProductImage product={p} /></div>
                        <div className="min-w-0"><div className="truncate font-medium text-slate-900">{p.name}</div><div className="text-xs text-slate-500">{p.sku}</div></div>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{catName(p.categoryId)}</td>
                    <td className="px-4 py-2.5"><div className="font-semibold">{inr(effPrice(p))}</div><div className="text-xs text-slate-400 line-through">{inr(p.mrp)}</div></td>
                    <td className="px-4 py-2.5">{stockBadge(p)}</td>
                    <td className="px-4 py-2.5"><button aria-label="Toggle featured" onClick={() => toggleProduct(p.id, 'featured')}><Star size={18} className={p.featured ? 'fill-gold-400 text-gold-500' : 'text-slate-300'} /></button></td>
                    <td className="px-4 py-2.5"><Toggle checked={p.active} onChange={() => toggleProduct(p.id, 'active')} label="Active" /></td>
                    <td className="px-4 py-2.5 text-right">
                      <Link to={`/admin/products/${p.id}`} aria-label="Edit" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Pencil size={16} /></Link>
                      <button aria-label="Delete" onClick={() => setDel(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <ConfirmSheet open={!!del} onClose={() => setDel(null)} danger confirmText="Delete product" title="Delete product?"
        text={del ? `"${del.name}" will be permanently removed from the store. Past orders keep their details.` : ''}
        onConfirm={() => { deleteProduct(del.id); toast('Product deleted', 'info') }} />
    </div>
  )
}
