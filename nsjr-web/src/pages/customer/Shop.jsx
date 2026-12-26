import { useMemo, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, PackageX, Shirt } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { ProductGrid } from '../../components/ProductCard.jsx'
import { PageHeader, Sheet, Button, Select, EmptyState, cx } from '../../components/ui.jsx'
import { effPrice, discountPct, totalStock, colorStock, sizeStock } from '../../lib/pricing.js'

const PRICE_BANDS = [
  { id: 'u500', label: 'Under ₹500', test: (p) => p < 500 },
  { id: '500-1000', label: '₹500 – ₹1,000', test: (p) => p >= 500 && p <= 1000 },
  { id: '1000-2000', label: '₹1,000 – ₹2,000', test: (p) => p > 1000 && p <= 2000 },
  { id: 'o2000', label: 'Above ₹2,000', test: (p) => p > 2000 },
]
const SORTS = {
  popular: ['Popularity', (a, b) => b.reviewCount - a.reviewCount],
  new: ['Newest first', (a, b) => new Date(b.createdAt) - new Date(a.createdAt)],
  'price-asc': ['Price: Low to High', (a, b) => effPrice(a) - effPrice(b)],
  'price-desc': ['Price: High to Low', (a, b) => effPrice(b) - effPrice(a)],
  discount: ['Biggest discount', (a, b) => discountPct(b) - discountPct(a)],
  rating: ['Customer rating', (a, b) => b.rating - a.rating],
}
const EMPTY = { sub: '', sizes: [], colors: [], prices: [], fabrics: [], inStock: false }

export function filterProducts(list, f) {
  return list.filter((p) => {
    if (f.sub && p.subcategory !== f.sub) return false
    if (f.sizes.length && !f.sizes.some((s) => p.sizes.includes(s) && sizeStock(p, s) > 0)) return false
    if (f.colors.length && !f.colors.some((c) => p.colors.some((pc) => pc.name === c) && colorStock(p, c) > 0)) return false
    if (f.prices.length && !f.prices.some((id) => PRICE_BANDS.find((b) => b.id === id).test(effPrice(p)))) return false
    if (f.fabrics.length && !f.fabrics.includes(p.fabric)) return false
    if (f.inStock && totalStock(p) <= 0) return false
    return true
  })
}

export default function ShopPage() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  return <Shop key={slug + params.toString()} />
}

function Shop() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const { activeCategories, visibleProducts } = useStore()
  const cat = activeCategories.find((c) => c.slug === slug)
  const [sort, setSort] = useState(params.get('sort') || (params.get('offers') ? 'discount' : 'popular'))
  const loc = useLocation()
  const [filters, setFilters] = useState({ ...EMPTY, sub: loc.state?.sub || '' })
  const [draft, setDraft] = useState(EMPTY)
  const [open, setOpen] = useState(false)

  const base = useMemo(() => {
    let list = visibleProducts
    if (cat) list = list.filter((p) => p.categoryId === cat.id || (p.collections || []).includes(cat.id))
    if (params.get('featured')) list = list.filter((p) => p.featured)
    if (params.get('offers')) list = list.filter((p) => discountPct(p) > 0)
    return list
  }, [visibleProducts, cat, params])

  const facets = useMemo(() => ({
    subs: cat?.subcategories?.filter((s) => base.some((p) => p.subcategory === s)) || [],
    sizes: [...new Set(base.flatMap((p) => p.sizes))],
    colors: [...new Map(base.flatMap((p) => p.colors).map((c) => [c.name, c])).values()],
    fabrics: [...new Set(base.map((p) => p.fabric).filter(Boolean))],
  }), [base, cat])

  const results = useMemo(() => filterProducts(base, filters).sort(SORTS[sort][1]), [base, filters, sort])
  const activeCount = filters.sizes.length + filters.colors.length + filters.prices.length + filters.fabrics.length + (filters.inStock ? 1 : 0)

  const title = cat?.name || (params.get('featured') ? 'Featured Products' : params.get('offers') ? 'Offers & Deals' : 'All Products')
  if (slug !== 'all' && !cat) return <EmptyState icon={PackageX} title="Category not found" text="This category may have been removed." />

  const filterPanel = (f, set) => (
    <FilterPanel facets={facets} f={f} set={set} />
  )

  return (
    <div className="animate-fade-up">
      <PageHeader eyebrow={cat ? 'Collection' : 'EMERME INDIA'} title={title} subtitle={`${results.length} product${results.length === 1 ? '' : 's'}`} />

      {/* Nothing added here yet: no filters or sorting to offer */}
      {base.length === 0 ? (
        <EmptyState icon={Shirt} title="Coming soon" text="New products are on their way. Take a look at our other collections meanwhile." action={<Button as={Link} to="/categories">Browse categories</Button>} />
      ) : (<>
      {facets.subs.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {['', ...facets.subs].map((s) => (
            <button key={s || 'all'} onClick={() => setFilters((f) => ({ ...f, sub: s }))}
              className={cx('h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition', filters.sub === s ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-200 bg-white text-slate-700')}>
              {s || 'All'}
            </button>
          ))}
        </div>
      )}

      {/* Mobile sticky toolbar */}
      <div className="mb-4 flex gap-2 md:hidden">
        <Button variant="outline" className="flex-1" onClick={() => { setDraft(filters); setOpen(true) }}>
          <SlidersHorizontal size={16} /> Filters {activeCount > 0 && <span className="rounded-full bg-brand-800 px-1.5 text-[11px] text-white">{activeCount}</span>}
        </Button>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} className="h-11 flex-1 py-0! text-sm" aria-label="Sort by">
          {Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </Select>
      </div>

      <div className="md:grid md:grid-cols-[240px_1fr] md:gap-8">
        <aside className="hidden md:block">
          <div className="sticky top-36 space-y-5 rounded-2xl border border-ice bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-brand-900">Filters</h3>
              {activeCount > 0 && <button className="text-sm font-medium text-brand-600" onClick={() => setFilters((f) => ({ ...EMPTY, sub: f.sub }))}>Clear all</button>}
            </div>
            {filterPanel(filters, setFilters)}
          </div>
        </aside>
        <div>
          <div className="mb-4 hidden items-center justify-end gap-2 md:flex">
            <span className="whitespace-nowrap text-sm text-slate-500">Sort by</span>
            <div className="w-56">
              <Select value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </div>
          </div>
          {results.length ? (
            <ProductGrid products={results} />
          ) : (
            <EmptyState icon={PackageX} title="No products match" text="Try removing some filters." action={<Button variant="outline" onClick={() => setFilters(EMPTY)}>Clear filters</Button>} />
          )}
        </div>
      </div>

      </>)}

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters"
        footer={
          <div className="flex gap-3">
            <Button variant="outline" block onClick={() => setDraft({ ...EMPTY, sub: draft.sub })}>Clear</Button>
            <Button block onClick={() => { setFilters(draft); setOpen(false) }}>Show {filterProducts(base, draft).length} results</Button>
          </div>
        }>
        {filterPanel(draft, setDraft)}
      </Sheet>
    </div>
  )
}

function FilterPanel({ facets, f, set }) {
  const toggle = (key, v) => set((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : [...x[key], v] }))
  return (
    <div className="space-y-6">
      <Group title="Size">
        <div className="flex flex-wrap gap-2">
          {facets.sizes.map((s) => (
            <Chip key={s} on={f.sizes.includes(s)} onClick={() => toggle('sizes', s)}>{s}</Chip>
          ))}
        </div>
      </Group>
      <Group title="Colour">
        <div className="flex flex-wrap gap-2">
          {facets.colors.map((c) => (
            <button key={c.name} type="button" onClick={() => toggle('colors', c.name)}
              className={cx('flex h-9 items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm transition', f.colors.includes(c.name) ? 'border-brand-700 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 bg-white text-slate-700')}>
              <span className="h-6 w-6 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Price">
        <div className="flex flex-wrap gap-2">
          {PRICE_BANDS.map((b) => <Chip key={b.id} on={f.prices.includes(b.id)} onClick={() => toggle('prices', b.id)}>{b.label}</Chip>)}
        </div>
      </Group>
      {facets.fabrics.length > 0 && (
        <Group title="Fabric">
          <div className="flex flex-wrap gap-2">
            {facets.fabrics.map((x) => <Chip key={x} on={f.fabrics.includes(x)} onClick={() => toggle('fabrics', x)}>{x}</Chip>)}
          </div>
        </Group>
      )}
      <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm font-medium text-slate-700">
        In stock only
        <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={f.inStock} onChange={(e) => set((x) => ({ ...x, inStock: e.target.checked }))} />
      </label>
    </div>
  )
}

const Group = ({ title, children }) => (
  <div>
    <h4 className="mb-2.5 text-sm font-semibold text-slate-900">{title}</h4>
    {children}
  </div>
)
const Chip = ({ on, children, ...p }) => (
  <button type="button" className={cx('h-9 min-w-11 rounded-full border px-3.5 text-sm transition', on ? 'border-brand-700 bg-brand-800 font-semibold text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300')} {...p}>
    {children}
  </button>
)
