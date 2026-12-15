import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { ProductImage } from './ProductArt.jsx'
import { Price, Rating, cx } from './ui.jsx'
import { effPrice, discountPct, totalStock } from '../lib/pricing.js'
import { useStore } from '../store/StoreContext.jsx'
import { useWishlistToggle } from '../lib/useWishlistToggle.js'

function ProductCard({ product, className }) {
  const { session } = useStore()
  const wishlist = useWishlistToggle()
  const wished = session.wishlist.includes(product.id)
  const out = totalStock(product) <= 0
  const off = discountPct(product)

  return (
    <div className={cx('group relative rounded-2xl bg-white p-2 ring-1 ring-ice transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-900/10', className)}>
      <Link to={`/product/${product.id}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-50">
          <ProductImage product={product} className="transition duration-500 group-hover:scale-105" />
          {off >= 10 && !out && (
            <span className="absolute left-2 top-2 rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">{off}% OFF</span>
          )}
          {product.offerPrice && !out && (
            <span className="absolute bottom-2 left-2 rounded-lg bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-brand-900">Offer</span>
          )}
          {out && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60">
              <span className="rounded-lg bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white">Out of stock</span>
            </div>
          )}
        </div>
        <div className="px-1.5 pb-1 pt-3">
          <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-slate-800">{product.name}</h3>
          <Price price={effPrice(product)} mrp={product.mrp} size="sm" className="mt-1" />
          {product.reviewCount > 0 && <Rating value={product.rating} count={product.reviewCount} className="mt-1.5" />}
        </div>
      </Link>
      <button
        type="button"
        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={wished}
        onClick={() => wishlist(product.id)}
        className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm backdrop-blur transition active:scale-90"
      >
        <Heart size={18} className={wished ? 'fill-rose-500 text-rose-500' : 'text-slate-600'} />
      </button>
    </div>
  )
}

export default memo(ProductCard)

export function ProductGrid({ products }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 xl:grid-cols-5 2xl:grid-cols-6">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  )
}
