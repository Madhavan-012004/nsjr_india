import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { useTheme } from '../../lib/theme.js'
import { PageHeader } from '../../components/ui.jsx'

export default function Categories() {
  const { activeCategories, visibleProducts } = useStore()
  const { dark } = useTheme()
  const count = (c) => visibleProducts.filter((p) => p.categoryId === c.id || (p.collections || []).includes(c.id)).length
  return (
    <div className="animate-fade-up">
      <PageHeader eyebrow="Collections" title="All Categories" subtitle="Garments and innerwear for men, women and kids" back={false} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {activeCategories.map((c) => (
          <div key={c.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
            <Link to={`/shop/${c.slug}`} className="flex items-center gap-4 p-3">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl" style={{ background: 'var(--art-bg)' }}><ProductImage image={c.image} art={c.art} color={dark ? '#39c95a' : '#3a0f34'} alt={c.name} /></div>
              <div className="flex-1">
                <div className="font-display text-lg font-bold text-brand-900">{c.name}</div>
                <div className="text-xs text-slate-500">{count(c)} products</div>
              </div>
              <ChevronRight size={20} className="text-slate-400" />
            </Link>
            {c.subcategories?.length > 0 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-slate-100 px-3 py-2.5">
                {c.subcategories.map((s) => (
                  <Link key={s} to={`/shop/${c.slug}`} state={{ sub: s }} className="shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">{s}</Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
