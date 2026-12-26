import { useT } from '../../lib/i18n.jsx'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { User, MapPin, Package, Heart, LogOut, ChevronRight, FileText, Truck, Phone } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Button, PageHeader } from '../../components/ui.jsx'
import { initials } from '../../lib/format.js'

const HELP = [
  [FileText, 'Return & Refunds', 'How returns and refunds work', '/info/returns'],
  [Truck, 'Shipping Policy', 'Charges and delivery times', '/info/shipping'],
  [Phone, 'Contact Us', 'We are happy to help', '/info/contact'],
]

export default function Account() {
  const tr = useT()
  const { user, isAdmin, logout, db, session } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()

  if (!user) {
    if (isAdmin) return <Navigate to="/admin" replace />
    return (
      <div className="animate-fade-up mx-auto max-w-3xl py-10">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600"><User size={36} /></div>
          <h1 className="mt-4 font-display text-3xl font-bold text-brand-900">{tr('Welcome to EMERME INDIA')}</h1>
          <p className="mt-1 text-sm text-slate-500">{tr('Login to view your orders, wishlist and saved addresses.')}</p>
          <div className="mt-6 flex gap-3">
            <Button as={Link} to="/login" block size="lg">{tr('Login')}</Button>
            <Button as={Link} to="/signup" variant="outline" block size="lg">{tr('Sign up')}</Button>
          </div>
        </div>
        <Group title={tr('Help & policies')} items={HELP} />
      </div>
    )
  }

  const orders = db.orders.filter((o) => o.userId === user.id)
  const count = (n, one, many) => (n ? `${n} ${n === 1 ? one : many}` : null)
  const mine = [
    [Package, 'My Orders', count(orders.length, 'order', 'orders') || 'Track and review your orders', '/orders'],
    [Heart, 'My Wishlist', count(session.wishlist.length, 'saved item', 'saved items') || 'Items you save appear here', '/wishlist'],
    [MapPin, 'Saved Addresses', count(user.addresses.length, 'address', 'addresses') || 'Add a delivery address', '/account/addresses'],
    [User, 'Personal Details', 'Name, mobile and password', '/account/details'],
  ]

  return (
    <div className="animate-fade-up">
      <PageHeader eyebrow="Your account" title={tr('My Account')} back={false} />
      <div className="mx-auto grid max-w-6xl gap-5 pt-2 lg:grid-cols-[320px_1fr] lg:items-start lg:gap-8">
        <aside className="overflow-hidden rounded-3xl border border-ice bg-white lg:sticky lg:top-40">
          <div className="h-20 bg-linear-to-r from-brand-800 to-brand-600" />
          <div className="-mt-10 px-5 pb-5 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-800 font-display text-2xl font-bold text-white ring-4 ring-white">{initials(user.name)}</div>
            <h2 className="mt-3 truncate font-display text-2xl font-bold text-brand-900">{user.name}</h2>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
            {user.phone && <p className="text-sm text-slate-500">+91 {user.phone}</p>}
            <div className="mt-5 grid grid-cols-3 divide-x divide-slate-100 border-y border-ice">
              <Stat to="/orders" n={orders.length} label={tr('Orders')} />
              <Stat to="/wishlist" n={session.wishlist.length} label={tr('Wishlist')} />
              <Stat to="/account/addresses" n={user.addresses.length} label={tr('Addresses')} />
            </div>
            <Button variant="outline" block className="mt-5" onClick={() => { logout(); toast('Logged out', 'info'); nav('/') }}>
              <LogOut size={17} /> Logout
            </Button>
          </div>
        </aside>
        <div className="min-w-0 space-y-7">
          <Group title={tr('My shopping')} items={mine} />
          <Group title={tr('Help & policies')} items={HELP} />
        </div>
      </div>
    </div>
  )
}

const Stat = ({ to, n, label }) => (
  <Link to={to} className="py-3 transition hover:bg-brand-50">
    <div className="text-xl font-bold text-slate-900 tabular-nums">{n}</div>
    <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</div>
  </Link>
)

const Group = ({ title, items }) => (
  <section className="mt-8 first:mt-0">
    <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-600">{title}</h3>
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map(([Icon, label, hint, to]) => (
        <Link key={to} to={to} className="group flex items-center gap-4 rounded-2xl border border-ice bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-900/10">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon size={21} strokeWidth={1.8} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900">{label}</span>
            <span className="block truncate text-xs text-slate-500">{hint}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  </section>
)
