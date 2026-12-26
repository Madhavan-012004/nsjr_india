import { useMemo, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Button, Field, Input, Select, cx } from '../../components/ui.jsx'
import { buildReport, REPORTS, DATED } from '../../lib/reports.js'
import { inr, fmtDate, fmtDateTime, toInputDate, daysAgo } from '../../lib/format.js'
import { toCSV, downloadFile } from '../../lib/csv.js'

export default function Reports() {
  const { db, categories } = useStore()
  const [type, setType] = useState('daily')
  const [from, setFrom] = useState(toInputDate(daysAgo(29)))
  const [to, setTo] = useState(toInputDate(new Date()))
  const report = useMemo(() => buildReport(type, db, categories, from, to), [type, from, to, db, categories])

  const store = db.settings.store
  const period = DATED.includes(type) ? `${fmtDate(from)} to ${fmtDate(to)}` : `As on ${fmtDate(new Date())}`

  const exportExcel = () => {
    const blocks = [
      [store.name, REPORTS[type], period, `Generated ${fmtDateTime(new Date())}`].join('\n'),
      toCSV(report.summary.map(([label, value]) => ({ label, value })), [{ label: 'Summary', value: 'label' }, { label: 'Value', value: 'value' }]),
      ...report.sections.map((s) => {
        const total = s.totals && { ...s.totals, [s.columns[0].key]: s.totalLabel || 'Total' }
        return s.title + '\n' + toCSV(total ? [...s.rows, total] : s.rows, s.columns.map((c) => ({ label: c.label, value: c.key })))
      }),
      report.notes.join('\n'),
    ]
    downloadFile(`emerme-${type}-report-${to}.csv`, blocks.join('\n\n'))
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="no-print grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
        <Field label="Report"><Select value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(REPORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        {DATED.includes(type) ? (
          <>
            <Field label="From"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To"><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
          </>
        ) : <div className="hidden lg:col-span-2 lg:block" />}
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <Button variant="outline" className="flex-1" onClick={exportExcel}><Download size={16} /> Excel</Button>
          <Button className="flex-1" onClick={() => window.print()}><Printer size={16} /> PDF</Button>
        </div>
      </div>

      <article className={cx('print-area report', ['order', 'customer'].includes(type) && 'report-wide', 'rounded-2xl bg-white p-5 ring-1 ring-slate-200/70 md:p-8')}>
        {/* Letterhead */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand-800 pb-4">
          <div>
            <div className="font-display text-2xl font-bold text-brand-900">{store.name}</div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">{store.tagline}</div>
            <div className="mt-2 text-xs leading-5 text-slate-500">
              {store.address && <div>{store.address}</div>}
              <div>{[store.phone, store.email].filter(Boolean).join(' · ')}</div>
              {store.gstin && <div>GSTIN: {store.gstin}</div>}
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-lg font-bold uppercase tracking-wide text-slate-900">{REPORTS[type]}</h2>
            <div className="mt-1 text-sm font-medium text-slate-700">{period}</div>
            <div className="text-xs text-slate-500">Generated {fmtDateTime(new Date())}</div>
          </div>
        </header>

        <section className="report-summary mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {report.summary.map(([label, value, money]) => (
            <div key={label} className="rounded-xl border border-slate-200 px-3.5 py-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
              <div className="mt-0.5 truncate text-lg font-bold tabular-nums text-slate-900">{money ? inr(value) : value}</div>
            </div>
          ))}
        </section>

        {report.sections.map((s) => <Section key={s.title} {...s} />)}

        <footer className="mt-6 border-t border-slate-200 pt-3 text-[11px] leading-5 text-slate-500">
          {report.notes.map((x) => <div key={x}>• {x}</div>)}
          <div className="mt-2 font-medium">Computer-generated report · {store.name} · Confidential</div>
        </footer>
      </article>
    </div>
  )
}

const NOWRAP = ['sku', 'id', 'date', 'phone', 'period', 'joined', 'last', 'color', 'size']

const show = (c, v) => (c.money ? (v < 0 ? '− ' + inr(-v) : inr(v)) : v === '' || v === undefined ? '—' : v)

function Section({ title, columns, rows, totals, totalLabel = 'Total', empty }) {
  const cell = (c) => cx('px-2.5 py-2 align-top', c.num && 'whitespace-nowrap text-right tabular-nums', c.wide && 'cell-wide min-w-44', NOWRAP.includes(c.key) && 'whitespace-nowrap')
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-brand-900">{title}</h3>
      {!rows.length ? <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">{empty}</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-y border-slate-300 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
              <tr>{columns.map((c) => <th key={c.key} className={cx(cell(c), 'font-bold')}>{c.label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => <tr key={i}>{columns.map((c) => <td key={c.key} className={cx(cell(c), 'text-slate-700')}>{show(c, r[c.key])}</td>)}</tr>)}
              {/* kept in tbody so a printed table shows its total once, not on every page */}
              {totals && (
                <tr className="border-y-2 border-slate-300 font-bold text-slate-900">
                  {columns.map((c, i) => <td key={c.key} className={cell(c)}>{i === 0 ? totalLabel : totals[c.key] === undefined ? '' : show(c, totals[c.key])}</td>)}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
