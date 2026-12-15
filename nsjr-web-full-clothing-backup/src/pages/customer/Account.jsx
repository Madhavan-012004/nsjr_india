import { Link, useNavigate } from 'react-router-dom'
import { User, MapPin, Package, Heart, LogOut, ChevronRight, FileText, HelpCircle, Phone } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Button } from '../../components/ui.jsx'
import { initials } from '../../lib/format.js'

export default function Account() {
  const { user, logout, db, session } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()

  if (!user) {
    return (
      <div className="animate-fade-up mx-auto max-w-md py-10 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600"><User size={36} /></div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Welcome to NSJR INDIA</h1>
        <p className="mt-1 text-sm text-slate-500">Login to view your orders, wishlist and saved addresses.</p>
        <div className="mt-6 flex gap-3">
          <Button as={Link} to="/login" block size="lg">Login</Button>
          <Button as={Link} to="/signup" variant="outline" block size="lg">Sign up</Button>
        </div>
        <Menu items={[[Heart, 'My Wishlist', '/wishlist'], [HelpCircle, 'Help & Policies', '/info/shipping']]} />
      </div>
    )
  }

  const orders = db.orders.filter((o) => o.userId === user.id)
  return (
    <div className="animate-fade-up mx-auto max-w-2xl pt-4 md:pt-6">
      <div className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-brand-800 to-brand-600 p-5 text-white">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/15 text-2xl font-bold ring-2 ring-white/30">{initials(user.name)}</div>
        <div className="min-w-0">
          <div className="truncate text-lg font-bold">{user.name}</div>
          <div className="truncate text-sm text-brand-100">{user.email}</div>
          {user.phone && <div className="text-sm text-brand-100">+91 {user.phone}</div>}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Stat to="/orders" n={orders.length} label="Orders" />
        <Stat to="/wishlist" n={session.wishlist.length} label="Wishlist" />
        <Stat to="/account/addresses" n={user.addresses.length} label="Addresses" />
      </div>
      <Menu items={[
        [User, 'Personal Details', '/account/details'],
        [MapPin, 'Saved Addresses', '/account/addresses'],
        [Package, 'My Orders', '/orders'],
        [Heart, 'My Wishlist', '/wishlist'],
      ]} />
      <Menu items={[
        [FileText, 'Return & Refund Policy', '/info/returns'],
        [HelpCircle, 'Shipping Policy', '/info/shipping'],
        [Phone, 'Contact Us', '/info/contact'],
      ]} />
      <button onClick={() => { logout(); toast('Logged out', 'info'); nav('/') }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-semibold text-rose-600 ring-1 ring-slate-200/70 hover:bg-rose-50">
        <LogOut size={18} /> Logout
      </button>
    </div>
  )
}

const Stat = ({ to, n, label }) => (
  <Link to={to} className="rounded-2xl bg-white py-3 ring-1 ring-slate-200/70">
    <div className="text-xl font-bold text-slate-900">{n}</div>
    <div className="text-xs text-slate-500">{label}</div>
  </Link>
)

const Menu = ({ items }) => (
  <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white text-left ring-1 ring-slate-200/70">
    {items.map(([Icon, label, to]) => (
      <Link key={to + label} to={to} className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon size={18} /></span>
        <span className="flex-1">{label}</span>
        <ChevronRight size={18} className="text-slate-400" />
      </Link>
    ))}
  </div>
)
