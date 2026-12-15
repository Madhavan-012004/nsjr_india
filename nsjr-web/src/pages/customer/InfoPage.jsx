import { useParams } from 'react-router-dom'
import { useStore } from '../../store/StoreContext.jsx'
import { PageHeader } from '../../components/ui.jsx'
import { PAGE_TITLES, pageText } from '../../lib/pages.js'

export default function InfoPage() {
  const { page } = useParams()
  const { db } = useStore()
  const s = db.settings.store
  const known = Object.hasOwn(PAGE_TITLES, page)
  const paras = known ? pageText(page, db.settings).split('\n').filter((p) => p.trim()) : ['This page does not exist.']
  const contact = page === 'contact'
    ? [['Phone', s.phone], ['WhatsApp', s.whatsapp], ['Email', s.email], ['Address', s.address], ['Working hours', s.hours]].filter(([, v]) => v)
    : []
  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader title={known ? PAGE_TITLES[page] : 'Page not found'} />
      <div className="space-y-3 rounded-2xl bg-white p-5 text-sm leading-6 text-slate-700 ring-1 ring-slate-200/70">
        {paras.map((p, i) => <p key={i}>{p}</p>)}
        {contact.length > 0 && (
          <dl className="space-y-2 border-t border-slate-100 pt-3">
            {contact.map(([k, v]) => (
              <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 font-semibold text-slate-900">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        )}
      </div>
    </div>
  )
}
