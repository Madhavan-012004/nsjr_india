import { useT } from '../lib/i18n.jsx'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { House, LayoutGrid, Search, ShoppingBag, User, Heart, MapPin, Phone, Mail, Clock, MessageCircle } from 'lucide-react'
import { Logo, cx } from '../components/ui.jsx'
import { useStore } from '../store/StoreContext.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import Ribbons from '../components/Ribbons.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'

const TAB_ROOTS = ['/', '/categories', '/account']
const HIDE_NAV = ['/product/', '/checkout', '/payment/', '/order-success', '/payment-failed', '/login', '/signup', '/invoice']

export default function CustomerLayout() {
  const { pathname } = useLocation()
  const showMobileHeader = TAB_ROOTS.includes(pathname)
  const hideNav = HIDE_NAV.some((p) => pathname.startsWith(p) || pathname.endsWith(p))

  return (
    <div className="flex min-h-dvh flex-col">
      <Ribbons />
      <DesktopHeader />
      {showMobileHeader && <MobileHeader />}
      <main className={cx('mx-auto w-full max-w-[1800px] flex-1 px-4 md:px-8', hideNav ? 'pb-6' : 'pb-24 max-md:min-h-dvh md:pb-10')}>
        <Outlet />
      </main>
      {!hideNav && <Footer />}
      {!hideNav && <BottomNav />}
    </div>
  )
}

function MobileHeader() {
  const tr = useT()
  const { session } = useStore()
  return (
    <header className="sticky top-0 z-30 border-b border-ice bg-white backdrop-blur md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Logo compact />
        <div className="flex items-center">
        <LanguageSwitcher />
        <ThemeToggle />
        <Link to="/wishlist" aria-label={tr('Wishlist')} className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 active:bg-slate-100">
          <Heart size={22} />
          {session.wishlist.length > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />}
        </Link>
        </div>
      </div>
    </header>
  )
}

function DesktopHeader() {
  const tr = useT()
  const { activeCategories, cartCount, session, user, isAdmin } = useStore()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-30 hidden border-b border-ice bg-(--hero-bg) backdrop-blur md:block">
      <div className="mx-auto flex h-20 max-w-[1800px] items-center gap-8 px-8">
        <Logo />
        <form className="ml-auto flex-1 max-w-md" onSubmit={(e) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`) }}>
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Search for vests, briefs, leggings…')} className="h-11 w-full rounded-full border border-ice bg-ice-light pl-10 pr-3 text-sm outline-none focus:border-brand-300 focus:bg-white focus:ring-4 focus:ring-brand-100" />
          </div>
        </form>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle withLabel />
          <HeaderIcon to="/wishlist" label={tr('Wishlist')} icon={Heart} badge={session.wishlist.length} />
          <HeaderIcon to="/account" label={user ? user.name.split(' ')[0] : isAdmin ? tr('Admin') : tr('Login')} icon={User} />
          <HeaderIcon to="/cart" label={tr('Cart')} icon={ShoppingBag} badge={cartCount} />
        </div>
      </div>
      <div className="border-t border-ice">
        <nav className="no-scrollbar mx-auto flex max-w-[1800px] items-center gap-7 overflow-x-auto whitespace-nowrap px-8 text-[13px] font-medium" aria-label={tr('Categories')}>
          <NavLink to="/" end className={({ isActive }) => cx('border-b-2 py-3 transition hover:text-brand-900', isActive ? 'border-(--nav-accent) text-brand-900' : 'border-transparent text-slate-600')}>{tr('Home')}</NavLink>
          {activeCategories.map((c) => (
            <NavLink key={c.id} to={`/shop/${c.slug}`} className={({ isActive }) => cx('border-b-2 py-3 transition hover:text-brand-900', isActive ? 'border-(--nav-accent) text-brand-900' : 'border-transparent text-slate-600 hover:border-brand-200')}>
              {c.name}
            </NavLink>
          ))}
          <NavLink to="/categories" className="ml-auto border-b-2 border-transparent py-3 text-slate-600 hover:text-brand-900">{tr('All categories')}</NavLink>
        </nav>
      </div>
    </header>
  )
}

function HeaderIcon({ to, label, icon: Icon, badge }) {
  return (
    <Link to={to} className="relative flex flex-col items-center rounded-xl px-3 py-1.5 text-slate-700 transition hover:bg-brand-50 hover:text-brand-800">
      <Icon size={20} />
      <span className="mt-0.5 text-[11px] font-medium">{label}</span>
      {badge > 0 && <span className="absolute right-1.5 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
    </Link>
  )
}

function BottomNav() {
  const tr = useT()
  const { cartCount } = useStore()
  const items = [
    { to: '/', label: tr('Home'), icon: House, end: true },
    { to: '/categories', label: tr('Categories'), icon: LayoutGrid },
    { to: '/search', label: tr('Search'), icon: Search },
    { to: '/cart', label: tr('Cart'), icon: ShoppingBag, badge: cartCount },
    { to: '/account', label: tr('Account'), icon: User },
  ]
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white backdrop-blur md:hidden" aria-label="Main">
      <div className="grid h-16 grid-cols-5">
        {items.map(({ to, label, icon: Icon, badge, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition', isActive ? 'text-brand-800' : 'text-slate-500')}>
            {({ isActive }) => (
              <>
                <span className={cx('flex h-8 w-14 items-center justify-center rounded-full transition', isActive && 'bg-brand-100')}>
                  <Icon size={21} strokeWidth={isActive ? 2.4 : 2} />
                </span>
                {label}
                {badge > 0 && <span className="absolute left-1/2 top-1.5 ml-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function Footer() {
  const tr = useT()
  const { db, activeCategories } = useStore()
  const s = db.settings.store
  const wa = s.whatsapp.replace(/\D/g, '')
  return (
    <footer className="mb-16 mt-16 border-t-2 border-gold-500 bg-brand-900/90 text-brand-100 md:mb-0">
      <div className="mx-auto grid max-w-[1800px] gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8 md:py-16">
        <div>
          <Logo light />
          <p className="mt-3 text-sm text-brand-200">{s.tagline}. {tr('Everyday comfort for the whole family.')}</p>
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white">
              <MessageCircle size={16} /> Chat on WhatsApp
            </a>
          )}
        </div>
        <FooterCol title={tr('Shop')}>
          {activeCategories.slice(0, 6).map((c) => <Link key={c.id} to={`/shop/${c.slug}`}>{c.name}</Link>)}
        </FooterCol>
        <FooterCol title={tr('Help')}>
          <Link to="/orders">{tr('Track Order')}</Link>
          <Link to="/info/shipping">{tr('Shipping Policy')}</Link>
          <Link to="/info/returns">{tr('Return & Refund')}</Link>
          <Link to="/info/terms">{tr('Terms & Conditions')}</Link>
          <Link to="/info/privacy">{tr('Privacy Policy')}</Link>
          <Link to="/info/contact">{tr('Contact Us')}</Link>
        </FooterCol>
        <FooterCol title={tr('Contact')}>
          {s.address && <span className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0" />{s.address}</span>}
          {s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="flex gap-2"><Phone size={16} className="shrink-0" />{s.phone}</a>}
          {s.email && <a href={`mailto:${s.email}`} className="flex gap-2"><Mail size={16} className="shrink-0" />{s.email}</a>}
          {s.hours && <span className="flex gap-2"><Clock size={16} className="shrink-0" />{s.hours}</span>}
        </FooterCol>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-brand-300">
        © {new Date().getFullYear()} {s.name}. {tr('All rights reserved.')}
      </div>
    </footer>
  )
}

const FooterCol = ({ title, children }) => (
  <div>
    <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">{title}</h4>
    <div className="flex flex-col gap-2 text-sm text-brand-200 [&_a:hover]:text-white">{children}</div>
  </div>
)
