import { ImagePlus, Plus, X } from 'lucide-react'
import { cx } from './ui.jsx'

/** One card per colour: main photo on top, the rest as thumbnails. Accepts clicks and dropped files. */
export default function ColorPhotos({ colors, photos, max, busy, onPick, onDrop, onChange }) {
  if (!colors.length) return <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">Select a colour above to add its photos.</p>
  const done = colors.filter((c) => photos[c.name]?.length).length

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-slate-500">{done} of {colors.length} colours have photos</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] items-start gap-3">
        {colors.map((c) => {
          const list = photos[c.name] || []
          const remove = (i) => onChange(c.name, list.filter((_, n) => n !== i))
          const makeMain = (i) => onChange(c.name, [list[i], ...list.filter((_, n) => n !== i)])
          return (
            <div key={c.name} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) onDrop(c.name, e.dataTransfer.files) }}>
              <div className="flex items-center gap-2 px-3 py-2.5">
                <span className="h-4 w-4 shrink-0 rounded-full border border-black/10" style={{ background: c.hex }} />
                <span className="truncate text-sm font-semibold text-slate-800">{c.name}</span>
                <span className={cx('ml-auto rounded-full px-2 text-xs font-semibold', list.length ? 'bg-brand-50 text-brand-800' : 'text-slate-400')}>{list.length}</span>
              </div>
              {list.length ? (
                <>
                  <div className="relative aspect-[4/5] bg-slate-50">
                    <img src={list[0]} alt={`${c.name} main photo`} className="h-full w-full object-cover" />
                    <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">Main</span>
                    <Remove label={`Remove ${c.name} main photo`} onClick={() => remove(0)} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-2">
                    {list.slice(1).map((src, n) => (
                      <div key={n} className="relative h-12 w-10 overflow-hidden rounded-md border border-slate-200">
                        <button type="button" title="Use as main photo" aria-label={`Use ${c.name} photo ${n + 2} as main`} onClick={() => makeMain(n + 1)} className="h-full w-full">
                          <img src={src} alt="" className="h-full w-full object-cover" />
                        </button>
                        <Remove small label={`Remove ${c.name} photo ${n + 2}`} onClick={() => remove(n + 1)} />
                      </div>
                    ))}
                    {list.length < max && (
                      <button type="button" aria-label={`Add ${c.name} photos`} disabled={Boolean(busy)} onClick={() => onPick(c.name)} className="flex h-12 w-10 items-center justify-center rounded-md border border-dashed border-brand-200 text-brand-700 hover:bg-brand-50">
                        <Plus size={16} />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <button type="button" aria-label={`Add ${c.name} photos`} disabled={Boolean(busy)} onClick={() => onPick(c.name)}
                  className="mx-2 mb-2 flex aspect-[4/5] w-[calc(100%-1rem)] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-200 bg-slate-50 text-brand-700 transition hover:bg-brand-50">
                  <ImagePlus size={24} strokeWidth={1.6} />
                  <span className="text-sm font-semibold">{busy === c.name ? 'Uploading…' : 'Add photos'}</span>
                  <span className="text-[11px] text-slate-500">or drag them here</span>
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const Remove = ({ label, small, ...p }) => (
  <button type="button" aria-label={label} className={cx('absolute flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-rose-600', small ? 'right-0 top-0 h-4 w-4' : 'right-2 top-2 h-7 w-7')} {...p}>
    <X size={small ? 10 : 15} />
  </button>
)
