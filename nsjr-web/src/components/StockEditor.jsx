import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button, cx } from './ui.jsx'
import { stockKey } from '../lib/pricing.js'

/** Stock entry one colour at a time. `onChange` receives only the quantities that changed. */
export default function StockEditor({ sizes, colors, stock, low = 5, onChange }) {
  const [picked, setPicked] = useState('')
  const [bulk, setBulk] = useState('10')

  if (!sizes.length || !colors.length) return <p className="text-sm text-slate-500">Select sizes and colours above, then enter how many pieces you have.</p>

  const color = colors.find((c) => c.name === picked) || colors[0]
  const qty = (s, c) => Number(stock[stockKey(s, c)] || 0)
  const clean = (v) => Math.max(0, parseInt(v || '0', 10) || 0)
  const set = (s, v) => onChange({ [stockKey(s, color.name)]: clean(v) })
  const fill = (list) => onChange(Object.fromEntries(list.flatMap((c) => sizes.map((s) => [stockKey(s, c.name), clean(bulk)]))))

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 text-sm text-slate-500">1. Choose a colour</div>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => {
            const total = sizes.reduce((a, s) => a + qty(s, c.name), 0)
            const on = c.name === color.name
            return (
              <button key={c.name} type="button" aria-pressed={on} onClick={() => setPicked(c.name)}
                className={cx('flex items-center gap-2.5 rounded-xl border-2 py-2 pl-2.5 pr-3.5 text-left transition', on ? 'border-brand-700 bg-brand-50' : 'border-slate-200 hover:border-brand-300')}>
                <span className="h-7 w-7 rounded-full border border-black/10" style={{ background: c.hex }} />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">{c.name}</span>
                  <span className={cx('block text-xs', total ? 'text-slate-500' : 'font-semibold text-rose-600')}>{total ? `${total} pieces` : 'No stock'}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm text-slate-500">2. Enter pieces for each size in <b className="text-slate-800">{color.name}</b></div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2.5">
          {sizes.map((s) => {
            const n = qty(s, color.name)
            return (
              <div key={s} className={cx('rounded-xl border p-2.5', n === 0 ? 'border-rose-300' : 'border-slate-200')}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-800">Size {s}</span>
                  {n === 0 ? <span className="text-[11px] font-semibold text-rose-600">Out</span> : n <= low && <span className="text-[11px] font-semibold text-gold-600">Low</span>}
                </div>
                <div className="flex items-center gap-1">
                  <Step label={`One less ${s} ${color.name}`} disabled={n === 0} onClick={() => set(s, n - 1)}><Minus size={16} /></Step>
                  <input type="number" min="0" inputMode="numeric" aria-label={`Stock ${s} ${color.name}`} value={n} onFocus={(e) => e.target.select()} onChange={(e) => set(s, e.target.value)}
                    className="h-9 w-full min-w-0 rounded-lg border border-slate-200 text-center font-semibold outline-none [appearance:textfield] focus:border-brand-400 focus:ring-2 focus:ring-brand-100 [&::-webkit-inner-spin-button]:appearance-none" />
                  <Step label={`One more ${s} ${color.name}`} onClick={() => set(s, n + 1)}><Plus size={16} /></Step>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm">
        <span className="font-medium text-slate-700">Quick fill: every size =</span>
        <input type="number" min="0" inputMode="numeric" aria-label="Quick fill quantity" value={bulk} onChange={(e) => setBulk(e.target.value)} className="h-9 w-20 rounded-lg border border-slate-200 bg-white text-center outline-none focus:border-brand-400" />
        <Button size="sm" variant="soft" onClick={() => fill([color])}>Only {color.name}</Button>
        {colors.length > 1 && <Button size="sm" variant="soft" onClick={() => fill(colors)}>All colours</Button>}
      </div>
    </div>
  )
}

const Step = ({ label, children, ...p }) => (
  <button type="button" aria-label={label} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-brand-50 disabled:opacity-35" {...p}>{children}</button>
)
