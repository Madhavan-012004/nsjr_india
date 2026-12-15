import { useState } from 'react'
import { cx } from './ui.jsx'
import { inr } from '../lib/format.js'

export function StatCard({ icon: Icon, label, value, sub, tone = 'brand' }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-700', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700',
    red: 'bg-rose-50 text-rose-700', blue: 'bg-sky-50 text-sky-700', slate: 'bg-slate-100 text-slate-700',
  }
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 sm:text-sm">{label}</span>
        {Icon && <span className={cx('flex h-9 w-9 items-center justify-center rounded-xl', tones[tone])}><Icon size={18} /></span>}
      </div>
      <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  )
}

export function Panel({ title, action, children, className, bodyClass = 'p-4' }) {
  return (
    <section className={cx('rounded-2xl bg-white ring-1 ring-slate-200/70', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

/** Simple responsive SVG bar chart with hover/tap tooltip. */
export function BarChart({ data, valueKey = 'revenue', format = inr, height = 180, color = 'var(--color-brand-600)' }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...data.map((d) => d[valueKey]))
  const w = 100 / data.length
  const step = Math.ceil(data.length / 7)
  return (
    <div className="relative">
      <div className="absolute left-0 top-0 text-[10px] text-slate-400">{format(max)}</div>
      <svg viewBox={`0 0 100 ${height / 3}`} preserveAspectRatio="none" className="mt-4 w-full" style={{ height }} role="img" aria-label="Bar chart">
        {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2="100" y1={(height / 3) * g} y2={(height / 3) * g} style={{ stroke: 'var(--color-ice)' }} strokeWidth="0.15" />)}
        {data.map((d, i) => {
          const h = (d[valueKey] / max) * (height / 3 - 2)
          return (
            <rect key={i} x={i * w + w * 0.18} width={w * 0.64} y={height / 3 - h} height={Math.max(h, 0.4)} rx="0.8"
              style={{ fill: hover === i ? 'var(--color-brand-700)' : color }} opacity={hover === null || hover === i ? 1 : 0.55}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)} />
          )
        })}
      </svg>
      <div className="mt-1 flex text-[10px] text-slate-400">
        {data.map((d, i) => <span key={i} className="text-center" style={{ width: `${w}%` }}>{i % step === 0 ? d.label : ''}</span>)}
      </div>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg" style={{ left: `clamp(0px, calc(${(hover + 0.5) * w}% - 50px), calc(100% - 110px))` }}>
          <div className="font-semibold">{data[hover].label}</div>
          <div>{format(data[hover][valueKey])} · {data[hover].orders} orders</div>
        </div>
      )}
    </div>
  )
}

export function HBar({ label, value, max, display, color = 'bg-brand-600' }) {
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-sm">
        <span className="truncate text-slate-700">{label}</span>
        <span className="shrink-0 font-semibold text-slate-900 tabular-nums">{display ?? value}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className={cx('h-2 rounded-full', color)} style={{ width: `${max ? Math.max(2, (value / max) * 100) : 0}%` }} />
      </div>
    </div>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
      {tabs.map((t) => {
        const [id, label, count] = Array.isArray(t) ? t : [t, t]
        return (
          <button key={id} onClick={() => onChange(id)}
            className={cx('flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition', value === id ? 'bg-brand-800 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50')}>
            {label}{count !== undefined && <span className={cx('rounded-full px-1.5 text-[11px]', value === id ? 'bg-white/20' : 'bg-slate-100')}>{count}</span>}
          </button>
        )
      })}
    </div>
  )
}
