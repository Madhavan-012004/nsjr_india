import { useT } from '../../lib/i18n.jsx'
import { Link } from 'react-router-dom'
import { Truck, RotateCcw, ShieldCheck, Banknote, Search, Ticket, ChevronRight, Shirt } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import HeroBanner from '../../components/HeroBanner.jsx'
import ProductCard, { ProductGrid } from '../../components/ProductCard.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { SectionTitle, EmptyState } from '../../components/ui.jsx'
import { discountPct, isCampaignLive } from '../../lib/pricing.js'
import { inr } from '../../lib/format.js'
import { useTheme } from '../../lib/theme.js'

export default function Home() {
  const tr = useT()
  const { db, activeCampaign, activeCategories, visibleProducts } = useStore()
  const featured = visibleProducts.filter((p) => p.featured)
  const offers = visibleProducts.filter((p) => discountPct(p) > 0).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 8)
  const newArrivals = [...visibleProducts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8)
  const coupons = db.coupons.filter((c) => c.public && isCampaignLive({ ...c, active: c.active }))
  const ship = db.settings.shipping
  const { dark } = useTheme()

  return (
    <div className="animate-fade-up space-y-10 pt-3 md:space-y-20 md:pt-6">
      {/* Mobile search shortcut */}
      <Link to="/search" className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-400 md:hidden">
        <Search size={18} /> Search for vests, briefs, leggings…
      </Link>

      <HeroBanner campaign={activeCampaign} />

      {/* Categories */}
      <section>
        <SectionTitle eyebrow="Collections" title={tr('Shop by Category')} to="/categories" />
        <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6 md:gap-4">
          {activeCategories.map((c, i) => (
            <Link key={c.id} to={`/shop/${c.slug}`} className="reveal group overflow-hidden rounded-2xl bg-white ring-1 ring-ice transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/10">
              <div className="aspect-[4/5] overflow-hidden" style={{ background: 'var(--art-bg)' }}>
                <ProductImage image={c.image} art={c.art} color={dark ? (i % 2 ? '#a31c1b' : '#39c95a') : (i % 2 ? '#eaaa00' : '#3a0f34')} alt={c.name} className="transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex min-h-12 items-center justify-center px-2 py-2 text-center text-xs font-semibold leading-tight text-brand-900 md:text-sm">{c.name}</div>
            </Link>
          ))}
        </div>
      </section>

      {visibleProducts.length === 0 && (
        <EmptyState icon={Shirt} title={tr('New collections coming soon')} text="Our products are being added. Please check back shortly." />
      )}

      {coupons.length > 0 && (
        <section className="grid gap-3 md:grid-cols-2">
          {coupons.slice(0, 2).map((c) => (
            <div key={c.id} className="flex items-center gap-4 rounded-2xl border border-dashed border-gold-500 bg-gold-300/20 px-5 py-4">
              <Ticket className="shrink-0 text-gold-600" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">Use code <span className="font-mono text-brand-800">{c.code}</span></div>
                <div className="truncate text-xs text-slate-600">{c.description}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {featured.length > 0 && (
        <section>
          <SectionTitle eyebrow="Handpicked" title={tr('Featured Products')} to="/shop/all?featured=1" />
          <div className="no-scrollbar snap-x-mandatory -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 xl:grid-cols-5">
            {featured.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} className="w-[44%] shrink-0 snap-start sm:w-[30%] md:w-auto" />
            ))}
          </div>
        </section>
      )}

      {offers.length > 0 && (
      <section>
        <SectionTitle eyebrow="Save more" title={tr('Offers & Deals')} to="/shop/all?offers=1" />
        <ProductGrid products={offers.slice(0, 5)} />
      </section>
      )}

      {newArrivals.length > 0 && (
      <section>
        <SectionTitle eyebrow="Just in" title={tr('New Arrivals')} to="/shop/all?sort=new" />
        <ProductGrid products={newArrivals} />
      </section>
      )}

      {/* Trust badges */}
      <section className="reveal grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-ice ring-1 ring-ice md:grid-cols-4">
        {[
          [Truck, 'Fast Delivery', ship.deliveryText.split('·')[0]],
          [RotateCcw, 'Easy Returns', `Within ${ship.returnDays} days, conditions apply`],
          [ShieldCheck, 'Secure Payments', 'UPI, cards, net banking & wallets'],
          [Banknote, 'Cash on Delivery', 'Pay when you receive'],
        ].map(([Icon, t, d]) => (
          <div key={t} className="flex flex-col items-center gap-2 bg-white px-4 py-6 text-center">
            <Icon size={24} strokeWidth={1.6} className="text-gold-500" />
            <div className="text-sm font-semibold text-brand-900">{t}</div>
            <div className="text-xs text-slate-500">{d}</div>
          </div>
        ))}
      </section>

      {/* Brand intro */}
      <section className="reveal rounded-3xl bg-brand-900 px-6 py-10 text-center md:py-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-400">{tr('Our promise')}</p>
        <h2 className="mt-3 font-display text-2xl font-bold text-white md:text-4xl">Welcome to {db.settings.store.name}</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-brand-200 md:text-base">
          Soft, breathable innerwear and easy everyday garments for men, women and kids, at honest prices.
        </p>
        <Link to="/shop/all" className="mt-6 inline-flex h-11 items-center rounded-full bg-gold-400 px-7 text-sm font-semibold text-brand-900 transition hover:bg-gold-300">{tr('Start Shopping')}</Link>
      </section>
    </div>
  )
}
