import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, Tags, Boxes, ClipboardList, Users, Megaphone, ChartColumn, FileText, Receipt,
  Bell, Palette, Settings, LogOut, CircleHelp, Menu, X, Store,
} from 'lucide-react'
import { useStore } from '../store/StoreContext.jsx'
import { Logo, cx } from '../components/ui.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'

export const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/customize-images', label: 'Image Customizer', icon: Palette },
  { to: '/admin/inventory', label: 'Inventory / Stock', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/offers', label: 'Offers & Banners', icon: Megaphone },
  { to: '/admin/analytics', label: 'Analytics', icon: ChartColumn },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/invoices', label: 'Invoices', icon: Receipt },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/pages', label: 'Help Pages', icon: CircleHelp },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminLayout() {
  const { db, adminLogout } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const nav = useNavigate()
  const unread = db.notifications.filter((n) => !n.read).length
  const pending = db.orders.filter((o) => o.status === 'Pending' && ['paid', 'cod'].includes(o.paymentStatus)).length

  useEffect(() => setOpen(false), [pathname])

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-4">
        <Logo compact />
        <button className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button>
      </div>
      <div className="mx-4 mb-3 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">Super Admin Panel</div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-brand-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100')}>
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {label === 'Orders' && pending > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{pending}</span>}
            {label === 'Notifications' && unread > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-slate-200 p-3">
        <Link to="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"><Store size={18} /> View Store</Link>
        <button onClick={() => { adminLogout(); nav('/login') }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"><LogOut size={18} /> Logout</button>
      </div>
    </div>
  )

  const current = ADMIN_NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))

  return (
    <div className="min-h-dvh bg-slate-100/70">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="animate-fade-up absolute inset-y-0 left-0 w-72 max-w-[85%] bg-white shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 bg-white px-3 backdrop-blur lg:h-16 lg:px-6">
          <button className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <h1 className="flex-1 truncate text-base font-semibold text-slate-900 lg:text-lg">{current?.label || 'Admin'}</h1>
          <ThemeToggle />
          <Link to="/admin/notifications" className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100" aria-label="Notifications">
            <Bell size={20} />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
          </Link>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-800 text-sm font-bold text-white">SA</div>
        </header>
        <main className="mx-auto max-w-7xl p-3 pb-10 sm:p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
