import { Link } from 'react-router-dom'
import { Bell, ShoppingBag, TriangleAlert, UserPlus, CheckCheck } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Button, EmptyState, cx } from '../../components/ui.jsx'
import { fmtDateTime } from '../../lib/format.js'

const ICON = { order: [ShoppingBag, 'bg-emerald-50 text-emerald-700'], stock: [TriangleAlert, 'bg-amber-50 text-amber-700'], customer: [UserPlus, 'bg-sky-50 text-sky-700'] }

export default function Notifications() {
  const { db, markNotificationRead, markAllNotificationsRead, clearNotifications } = useStore()
  const list = db.notifications
  return (
    <div className="animate-fade-up space-y-4">
      {list.length > 0 && (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}><CheckCheck size={16} /> Mark all read</Button>
          <Button variant="ghost" size="sm" onClick={clearNotifications}>Clear all</Button>
        </div>
      )}
      {!list.length ? <EmptyState icon={Bell} title="No notifications" text="New orders, low stock and signups will appear here." /> : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          {list.map((n) => {
            const [Icon, cls] = ICON[n.type] || [Bell, 'bg-slate-100 text-slate-600']
            return (
              <Link key={n.id} to={n.link || '#'} onClick={() => markNotificationRead(n.id)} className={cx('flex gap-3 px-4 py-3 hover:bg-slate-50', !n.read && 'bg-brand-50/40')}>
                <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', cls)}><Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">{n.title}{!n.read && <span className="h-2 w-2 rounded-full bg-brand-600" />}</div>
                  <div className="text-sm text-slate-600">{n.body}</div>
                  <div className="text-xs text-slate-400">{fmtDateTime(n.at)}</div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
