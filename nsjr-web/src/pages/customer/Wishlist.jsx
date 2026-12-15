import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { ProductGrid } from '../../components/ProductCard.jsx'
import { PageHeader, EmptyState, Button } from '../../components/ui.jsx'

export default function Wishlist() {
  const { session, db, user } = useStore()
  const items = session.wishlist.map((id) => db.products.find((p) => p.id === id && p.active)).filter(Boolean)
  if (!user) {
    return (
      <>
        <PageHeader title="My Wishlist" />
        <EmptyState icon={Heart} title="Login to see your wishlist" text="Saved items are kept with your account." action={<Button as={Link} to="/login?next=/wishlist">Login / Sign up</Button>} />
      </>
    )
  }
  return (
    <div className="animate-fade-up">
      <PageHeader title="My Wishlist" subtitle={items.length ? `${items.length} item(s)` : undefined} />
      {items.length ? <ProductGrid products={items} /> : (
        <EmptyState icon={Heart} title="Your wishlist is empty" text="Tap the heart on any product to save it for later." action={<Button as={Link} to="/shop/all">Explore Products</Button>} />
      )}
    </div>
  )
}
