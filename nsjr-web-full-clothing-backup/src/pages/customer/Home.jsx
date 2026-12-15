import { Link } from 'react-router-dom'
import { Truck, RotateCcw, ShieldCheck, Banknote, Search, Ticket, ChevronRight, Shirt } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import HeroBanner from '../../components/HeroBanner.jsx'
import ProductCard, { ProductGrid } from '../../components/ProductCard.jsx'
import { ProductImage } from '../../components/ProductArt.jsx'
import { SectionTitle, EmptyState } from '../../components/ui.jsx'
import { discountPct, isCampaignLive } from '../../lib/pricing.js'
import { inr } from '../../lib/format.js'

export default function Home() {
  const { db, activeCampaign, activeCategories, visibleProducts } = useStore()
  const featured = visibleProducts.filter((p) => p.featured)
  const offers = visibleProducts.filter((p) => discountPct(p) > 0).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 8)
  const newArrivals = [...visibleProducts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8)
  const coupons = db.coupons.filter((c) => c.public && isCampaignLive({ ...c, active: c.active }))
  const ship = db.settings.shipping

  return (
    <div className="animate-fade-up space-y-8 pt-3 md:space-y-12 md:pt-6">
      {/* Mobile search shortcut */}
      <Link to="/search" className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-400 md:hidden">
        <Search size={18} /> Search for shirts, sarees, kurtis…
      </Link>

      <HeroBanner campaign={activeCampaign} />

      {/* Categories */}
      <section>
        <SectionTitle title="Shop by Category" to="/categories" />
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-8 md:px-0">
          {activeCategories.map((c) => (
            <Link key={c.id} to={`/shop/${c.slug}`} className="group flex w-[72px] shrink-0 flex-col items-center gap-2 md:w-auto">
              <div className="h-[72px] w-[72px] overflow-hidden rounded-full ring-2 ring-white transition group-hover:ring-brand-300 md:h-24 md:w-24" style={{ background: c.tint }}>
                <ProductImage image={c.image} art={c.art} color="#6352c9" alt={c.name} />
              </div>
              <span className="text-center text-xs font-medium leading-tight text-slate-700">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {visibleProducts.length === 0 && (
        <EmptyState icon={Shirt} title="New collections coming soon" text="Our products are being added. Please check back shortly." />
      )}

      {/* Offer strip */}
      <section className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0">
        <div className="flex min-w-[260px] items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-800 to-brand-600 p-4 text-white">
          <Truck className="shrink-0" />
          <div>
            <div className="text-sm font-semibold">Free Shipping</div>
            <div className="text-xs text-brand-100">On all orders above {inr(ship.freeAbove)}</div>
          </div>
        </div>
        {coupons.slice(0, 2).map((c) => (
          <div key={c.id} className="flex min-w-[260px] items-center gap-3 rounded-2xl border border-dashed border-gold-500 bg-gold-300/30 p-4">
            <Ticket className="shrink-0 text-gold-600" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900">Use code <span className="font-mono text-brand-800">{c.code}</span></div>
              <div className="truncate text-xs text-slate-600">{c.description}</div>
            </div>
          </div>
        ))}
      </section>

      {featured.length > 0 && (
        <section>
          <SectionTitle title="Featured Products" to="/shop/all?featured=1" />
          <div className="no-scrollbar snap-x-mandatory -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
            {featured.slice(0, 8).map((p) => (
              <ProductCard key={p.id} product={p} className="w-[44%] shrink-0 snap-start sm:w-[30%] md:w-auto" />
            ))}
          </div>
        </section>
      )}

      {/* Big category tiles */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {activeCategories.slice(0, 3).map((c, i) => (
          <Link key={c.id} to={`/shop/${c.slug}`} className={`group relative overflow-hidden rounded-3xl ${i === 0 ? 'col-span-2 aspect-[2/1] md:col-span-1 md:aspect-[4/5]' : 'aspect-[4/5]'}`} style={{ background: c.tint }}>
            <div className="absolute inset-0 transition duration-500 group-hover:scale-105">
              <ProductImage image={c.image} art={c.art} color={['#3a2d86', '#be185d', '#ca8a04'][i]} alt={c.name} />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4">
              <div className="text-lg font-bold text-white">{c.name}</div>
              <div className="flex items-center text-xs font-medium text-white/85">Explore collection <ChevronRight size={14} /></div>
            </div>
          </Link>
        ))}
      </section>

      {offers.length > 0 && (
      <section>
        <SectionTitle title="Offers & Deals" to="/shop/all?offers=1" />
        <ProductGrid products={offers.slice(0, 4)} />
      </section>
      )}

      {newArrivals.length > 0 && (
      <section>
        <SectionTitle title="New Arrivals" to="/shop/all?sort=new" />
        <ProductGrid products={newArrivals} />
      </section>
      )}

      {/* Trust badges */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [Truck, 'Fast Delivery', ship.deliveryText.split('·')[0]],
          [RotateCcw, 'Easy Returns', `${ship.returnDays}-day hassle-free returns`],
          [ShieldCheck, 'Secure Payments', 'UPI, cards, net banking & wallets'],
          [Banknote, 'Cash on Delivery', 'Pay when you receive'],
        ].map(([Icon, t, d]) => (
          <div key={t} className="flex flex-col items-start gap-2 rounded-2xl border border-slate-200/70 bg-white p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon size={20} /></span>
            <div className="text-sm font-semibold text-slate-900">{t}</div>
            <div className="text-xs text-slate-500">{d}</div>
          </div>
        ))}
      </section>

      {/* Brand intro */}
      <section className="rounded-3xl bg-brand-50 p-6 text-center md:p-10">
        <h2 className="font-display text-2xl font-bold text-brand-900 md:text-3xl">Welcome to {db.settings.store.name}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 md:text-base">
          From breathable cotton everyday wear to rich traditional silks, we bring you quality clothing for the whole family at honest prices.
        </p>
        <Link to="/shop/all" className="mt-5 inline-flex h-11 items-center rounded-xl bg-brand-800 px-6 text-sm font-semibold text-white">Start Shopping</Link>
      </section>
    </div>
  )
}
