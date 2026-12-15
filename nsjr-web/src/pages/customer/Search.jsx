import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon, ArrowLeft, X, Clock, TrendingUp } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { ProductGrid } from '../../components/ProductCard.jsx'
import { EmptyState } from '../../components/ui.jsx'

const POPULAR = ['Vest', 'Briefs', 'Trunks', 'Bra', 'Camisole', 'Leggings', 'T-Shirt']

export default function Search() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const { visibleProducts, categories, session, addRecentSearch, clearRecentSearches } = useStore()
  const nav = useNavigate()
  const inputRef = useRef(null)

  useEffect(() => { if (!params.get('q')) inputRef.current?.focus() }, [params])
  useEffect(() => { setQ(params.get('q') || '') }, [params])

  const term = q.trim().toLowerCase()
  const results = useMemo(() => {
    if (!term) return []
    const words = term.split(/\s+/)
    return visibleProducts.filter((p) => {
      const cat = categories.find((c) => c.id === p.categoryId)?.name || ''
      const hay = [p.name, p.subcategory, p.fabric, p.pattern, p.occasion, p.gender, cat, ...p.colors.map((c) => c.name)].join(' ').toLowerCase()
      return words.every((w) => hay.includes(w.replace(/s$/, '')))
    })
  }, [term, visibleProducts, categories])

  const go = (value) => {
    setQ(value)
    setParams(value ? { q: value } : {}, { replace: true })
    addRecentSearch(value)
  }

  return (
    <div className="animate-fade-up">
      <form onSubmit={(e) => { e.preventDefault(); go(q); inputRef.current?.blur() }} className="sticky top-0 z-20 -mx-4 flex items-center gap-1 bg-(--hero-bg) px-4 py-3 backdrop-blur md:static md:mx-0 md:px-0 md:pt-6">
        <button type="button" aria-label="Go back" onClick={() => nav(-1)} className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full md:hidden"><ArrowLeft size={20} /></button>
        <div className="relative flex-1">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input ref={inputRef} type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, colours, fabrics…"
            className="h-12 w-full rounded-full border border-slate-200 bg-white pl-11 pr-11 outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-100" />
          {q && <button type="button" aria-label="Clear" onClick={() => { setQ(''); setParams({}, { replace: true }); inputRef.current?.focus() }} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"><X size={16} /></button>}
        </div>
      </form>

      {!term ? (
        <div className="space-y-6 pt-2">
          {session.recentSearches.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-brand-900">Recent searches</h3>
                <button onClick={clearRecentSearches} className="text-xs font-semibold text-brand-600">Clear</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {session.recentSearches.map((s) => (
                  <button key={s} onClick={() => go(s)} className="flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-sm text-slate-700"><Clock size={14} className="text-slate-400" />{s}</button>
                ))}
              </div>
            </section>
          )}
          <section>
            <h3 className="mb-2 font-display text-xl font-bold text-brand-900">Popular searches</h3>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((s) => (
                <button key={s} onClick={() => go(s)} className="flex h-9 items-center gap-1.5 rounded-full bg-brand-50 px-3.5 text-sm font-medium text-brand-800"><TrendingUp size={14} />{s}</button>
              ))}
            </div>
          </section>
          <section>
            <h3 className="mb-2 font-display text-xl font-bold text-brand-900">Browse categories</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {categories.filter((c) => c.active).map((c) => (
                <Link key={c.id} to={`/shop/${c.slug}`} className="rounded-xl bg-white px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200/70">{c.name}</Link>
              ))}
            </div>
          </section>
        </div>
      ) : results.length ? (
        <>
          <p className="mb-3 text-sm text-slate-500">{results.length} result{results.length > 1 ? 's' : ''} for “{q.trim()}”</p>
          <ProductGrid products={results} />
        </>
      ) : (
        <EmptyState icon={SearchIcon} title="No results found" text={`We couldn't find anything for “${q.trim()}”. Try another word like "vest" or "cotton".`} />
      )}
    </div>
  )
}
