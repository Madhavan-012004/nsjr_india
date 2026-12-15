import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, ImagePlus, X, Calendar, Monitor, Smartphone } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Tabs } from '../../components/admin.jsx'
import HeroBanner from '../../components/HeroBanner.jsx'
import { Button, Field, Input, Select, Sheet, Toggle, Badge, ConfirmSheet, Textarea } from '../../components/ui.jsx'
import { FESTIVAL_THEMES, DEFAULT_SETTINGS } from '../../data/seed.js'
import { isCampaignLive, couponCheck } from '../../lib/pricing.js'
import { compressImage } from '../../lib/image.js'
import { fmtDate, toInputDate, daysAgo, inr } from '../../lib/format.js'

const today = () => toInputDate(new Date())

export default function Offers() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'banners'
  return (
    <div className="animate-fade-up space-y-4">
      <Tabs tabs={[['banners', 'Festival Banners'], ['text', 'Home Banner Text'], ['coupons', 'Coupons']]} value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} />
      {tab === 'banners' ? <Campaigns /> : tab === 'text' ? <HeroText /> : <Coupons />}
    </div>
  )
}

const HERO_FIELDS = [
  ['eyebrow', 'Small line above the headline', 40],
  ['line1', 'Headline – line 1', 18],
  ['line2', 'Headline – line 2', 18],
  ['highlight', 'Headline – highlighted line', 18],
  ['button', 'Button text', 30],
  ['subtitle', 'Description', 140],
]

/** The quote lines on the home banner. Shown whenever no festival campaign is live. */
function HeroText() {
  const { db, saveSettings, activeCampaign } = useStore()
  const { toast } = useToast()
  const saved = { ...DEFAULT_SETTINGS.hero, ...db.settings.hero }
  const [v, setV] = useState(saved)
  const dirty = JSON.stringify(v) !== JSON.stringify(saved)
  const save = (next) => {
    setV(next)
    saveSettings('hero', next)
    toast('Home banner text saved')
  }
  return (
    <form className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70" onSubmit={(e) => { e.preventDefault(); save(v) }}>
      <p className="text-sm text-slate-600">
        These lines appear on the home page banner. Leave a line empty to hide it.
        {activeCampaign && <b className="block text-amber-700">The campaign “{activeCampaign.name}” is live, so its banner is showing instead.</b>}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {HERO_FIELDS.map(([key, label, max]) => (
          <Field key={key} label={label} hint={`${v[key].length}/${max} characters`} className={key === 'subtitle' ? 'sm:col-span-2' : ''}>
            {key === 'subtitle'
              ? <Textarea rows={2} maxLength={max} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} />
              : <Input maxLength={max} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} />}
          </Field>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!dirty}>Save</Button>
        <Button variant="outline" onClick={() => save({ ...DEFAULT_SETTINGS.hero })}>Restore original text</Button>
      </div>
    </form>
  )
}

function Campaigns() {
  const { db, saveCampaign, deleteCampaign, activeCampaign } = useStore()
  const { toast } = useToast()
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)

  const status = (c) => {
    if (!c.active) return ['Inactive', 'slate']
    if (isCampaignLive(c)) return ['Live on homepage', 'green']
    if (c.startDate && new Date(c.startDate) > new Date()) return ['Scheduled', 'blue']
    return ['Expired', 'amber']
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 sm:flex-row sm:items-center">
        <div className="flex-1 text-sm text-slate-600">
          <b className="text-slate-900">Homepage Hero:</b> {activeCampaign ? <>showing <b>{activeCampaign.name}</b> until {fmtDate(activeCampaign.endDate)}</> : 'no live campaign – the default brand banner is shown.'}
          {db.settings.campaigns.singleActive && <div className="text-xs text-slate-500">Only one campaign can be active at a time (change in Settings).</div>}
        </div>
        <Button onClick={() => setEdit({ name: '', festival: 'diwali', title: '', subtitle: '', ctaText: 'Shop Now', ctaLink: '/shop/all', startDate: today(), endDate: toInputDate(daysAgo(-14)), active: true, showText: true, imageDesktop: '', imageMobile: '' })}>
          <Plus size={18} /> New Campaign
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {db.campaigns.map((c) => {
          const [label, color] = status(c)
          return (
            <div key={c.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
              <div className="pointer-events-none origin-top scale-100 p-2"><HeroBanner campaign={c} preview /></div>
              <div className="flex items-center gap-3 px-4 pb-4 pt-1">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="truncate font-semibold text-slate-900">{c.name}</span><Badge color={color}>{label}</Badge></div>
                  <div className="flex items-center gap-1 text-xs text-slate-500"><Calendar size={12} />{c.startDate ? fmtDate(c.startDate) : 'Any time'} – {c.endDate ? fmtDate(c.endDate) : 'No end'}</div>
                </div>
                <Toggle checked={c.active} onChange={(v) => { saveCampaign({ ...c, active: v }); toast(v ? 'Campaign activated' : 'Campaign deactivated', 'info') }} label="Active" />
                <button aria-label="Edit" onClick={() => setEdit(c)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Pencil size={16} /></button>
                <button aria-label="Delete" onClick={() => setDel(c)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
              </div>
            </div>
          )
        })}
      </div>
      {edit && <CampaignEditor value={edit} onClose={() => setEdit(null)} onSave={(c) => { saveCampaign(c); toast('Campaign saved'); setEdit(null) }} />}
      <ConfirmSheet open={!!del} onClose={() => setDel(null)} danger confirmText="Delete" title="Delete campaign?" text={del ? `"${del.name}" and its banner images will be removed.` : ''}
        onConfirm={() => { deleteCampaign(del.id); toast('Campaign deleted', 'info') }} />
    </>
  )
}

function CampaignEditor({ value, onClose, onSave }) {
  const { toast } = useToast()
  const [c, setC] = useState(value)
  const [busy, setBusy] = useState('')
  const deskRef = useRef(null)
  const mobRef = useRef(null)
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }))

  const upload = async (key, file, max) => {
    if (!file) return
    setBusy(key)
    try { set(key, await compressImage(file, max, 0.82)) } catch (e) { toast(e.message, 'error') } finally { setBusy('') }
  }
  const save = () => {
    if (!c.name.trim()) return toast('Enter a campaign name', 'error')
    if (c.startDate && c.endDate && c.endDate < c.startDate) return toast('End date must be after start date', 'error')
    onSave({ ...c, name: c.name.trim() })
  }

  return (
    <Sheet open onClose={onClose} wide title={c.id ? 'Edit Campaign' : 'New Festival Campaign'} footer={<div className="flex gap-3"><Button variant="outline" block onClick={onClose}>Cancel</Button><Button block onClick={save}>Save Campaign</Button></div>}>
      <div className="space-y-4">
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Live preview</span>
          <HeroBanner campaign={c} preview />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Campaign name" required><Input value={c.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Diwali Dhamaka 2026" /></Field>
          <Field label="Festival theme" hint="Used for the built-in festive artwork when no image is uploaded">
            <Select value={c.festival} onChange={(e) => set('festival', e.target.value)}>{FESTIVAL_THEMES.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          </Field>
          <Field label="Offer title"><Input value={c.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Light Up Your Wardrobe" /></Field>
          <Field label="CTA button text"><Input value={c.ctaText} onChange={(e) => set('ctaText', e.target.value)} placeholder="Shop Now" /></Field>
          <Field label="Offer description" className="sm:col-span-2"><Textarea rows={2} value={c.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="e.g. Up to 50% OFF on festive collections" /></Field>
          <Field label="CTA link" hint="e.g. /shop/traditional or /shop/all?offers=1"><Input value={c.ctaLink} onChange={(e) => set('ctaLink', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date"><Input type="date" value={c.startDate} onChange={(e) => set('startDate', e.target.value)} /></Field>
            <Field label="End date"><Input type="date" value={c.endDate} onChange={(e) => set('endDate', e.target.value)} /></Field>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[['imageDesktop', 'Desktop banner', '1920 × 700 px', Monitor, deskRef, 1920], ['imageMobile', 'Mobile banner', '1080 × 810 px', Smartphone, mobRef, 1080]].map(([key, label, size, Icon, ref, max]) => (
            <div key={key} className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"><Icon size={16} />{label} <span className="text-xs font-normal text-slate-400">({size})</span></div>
              {c[key] ? (
                <div className="relative overflow-hidden rounded-lg">
                  <img src={c[key]} alt="" className="aspect-[16/7] w-full object-cover" />
                  <button aria-label="Remove image" onClick={() => set(key, '')} className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-rose-600 shadow"><X size={14} /></button>
                </div>
              ) : (
                <button type="button" onClick={() => ref.current.click()} className="flex aspect-[16/7] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-brand-200 text-xs font-medium text-brand-700 hover:bg-brand-50">
                  <ImagePlus size={20} />{busy === key ? 'Uploading…' : 'Upload image'}
                </button>
              )}
              <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { upload(key, e.target.files[0], max); e.target.value = '' }} />
            </div>
          ))}
        </div>
        <div className="space-y-3 rounded-xl bg-slate-50 p-3 text-sm">
          <label className="flex items-center justify-between gap-3"><span><b className="block text-slate-800">Active</b><span className="text-xs text-slate-500">Shows automatically on the homepage between the start and end dates</span></span><Toggle checked={c.active} onChange={(v) => set('active', v)} label="Active" /></label>
          <label className="flex items-center justify-between gap-3"><span><b className="block text-slate-800">Show text on banner</b><span className="text-xs text-slate-500">Turn off if your uploaded image already contains the offer text</span></span><Toggle checked={c.showText !== false} onChange={(v) => set('showText', v)} label="Show text" /></label>
        </div>
      </div>
    </Sheet>
  )
}

function Coupons() {
  const { db, saveCoupon, deleteCoupon } = useStore()
  const { toast } = useToast()
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const desc = (c) => c.type === 'percent' ? `${c.value}% off${c.maxDiscount ? ` (max ${inr(c.maxDiscount)})` : ''}` : c.type === 'flat' ? `${inr(c.value)} off` : 'Free shipping'

  const save = () => {
    if (!/^[A-Z0-9]{3,20}$/.test(edit.code.trim().toUpperCase())) return toast('Code must be 3–20 letters/numbers', 'error')
    if (edit.type !== 'freeship' && !(Number(edit.value) > 0)) return toast('Enter the discount value', 'error')
    if (edit.type === 'percent' && Number(edit.value) > 90) return toast('Percentage cannot exceed 90%', 'error')
    const r = saveCoupon({ ...edit, value: Number(edit.value || 0), maxDiscount: Number(edit.maxDiscount || 0), minOrder: Number(edit.minOrder || 0), usageLimit: Number(edit.usageLimit || 0) })
    if (!r.ok) return toast(r.error, 'error')
    toast('Coupon saved')
    setEdit(null)
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => setEdit({ code: '', description: '', type: 'percent', value: 10, maxDiscount: '', minOrder: '', usageLimit: '', startDate: '', endDate: '', active: true, public: true })}><Plus size={18} /> New Coupon</Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {db.coupons.map((c) => {
          const valid = couponCheck(c, Number.MAX_SAFE_INTEGER).ok
          return (
            <div key={c.id} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
              <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-brand-200 bg-brand-50 text-center">
                <span className="text-lg font-bold text-brand-800">{c.type === 'percent' ? `${c.value}%` : c.type === 'flat' ? `₹${c.value}` : '🚚'}</span>
                <span className="text-[10px] font-semibold uppercase text-brand-600">{c.type === 'freeship' ? 'Ship' : 'Off'}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5"><span className="font-mono font-bold text-slate-900">{c.code}</span>{c.active && valid ? <Badge color="green">Active</Badge> : <Badge color="slate">{c.active ? 'Expired / limit' : 'Inactive'}</Badge>}{!c.public && <Badge color="amber">Hidden</Badge>}</div>
                <div className="text-xs text-slate-600">{desc(c)}{c.minOrder ? ` · Min ${inr(c.minOrder)}` : ''}</div>
                <div className="text-xs text-slate-500">Used {c.used || 0}{c.usageLimit ? ` / ${c.usageLimit}` : ''} · {c.endDate ? `Ends ${fmtDate(c.endDate)}` : 'No expiry'}</div>
              </div>
              <div className="flex flex-col items-end justify-between">
                <Toggle checked={c.active} onChange={(v) => saveCoupon({ ...c, active: v })} label="Active" />
                <div className="flex">
                  <button aria-label="Edit" onClick={() => setEdit({ ...c })} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Pencil size={15} /></button>
                  <button aria-label="Delete" onClick={() => setDel(c)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit Coupon' : 'New Coupon'} footer={<Button block onClick={save}>Save Coupon</Button>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Coupon code" required><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase().replace(/\s/g, '') })} className="font-mono" placeholder="DIWALI20" /></Field>
              <Field label="Type">
                <Select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}><option value="percent">Percentage</option><option value="flat">Flat amount</option><option value="freeship">Free shipping</option></Select>
              </Field>
              {edit.type !== 'freeship' && <Field label={edit.type === 'percent' ? 'Discount %' : 'Discount ₹'}><Input type="number" min="0" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} /></Field>}
              {edit.type === 'percent' && <Field label="Max discount ₹" hint="0 = no cap"><Input type="number" min="0" value={edit.maxDiscount} onChange={(e) => setEdit({ ...edit, maxDiscount: e.target.value })} /></Field>}
              <Field label="Minimum order ₹"><Input type="number" min="0" value={edit.minOrder} onChange={(e) => setEdit({ ...edit, minOrder: e.target.value })} /></Field>
              <Field label="Usage limit" hint="0 = unlimited"><Input type="number" min="0" value={edit.usageLimit} onChange={(e) => setEdit({ ...edit, usageLimit: e.target.value })} /></Field>
              <Field label="Start date"><Input type="date" value={edit.startDate} onChange={(e) => setEdit({ ...edit, startDate: e.target.value })} /></Field>
              <Field label="End date"><Input type="date" value={edit.endDate} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} /></Field>
            </div>
            <Field label="Description (shown to customers)"><Input value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} placeholder="e.g. 20% off on orders above ₹2,499" /></Field>
            <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm"><span><b className="block text-slate-800">Show at checkout</b><span className="text-xs text-slate-500">Off = secret code only customers you share it with can use</span></span><Toggle checked={edit.public} onChange={(v) => setEdit({ ...edit, public: v })} label="Public" /></label>
          </div>
        )}
      </Sheet>
      <ConfirmSheet open={!!del} onClose={() => setDel(null)} danger confirmText="Delete" title="Delete coupon?" text={del ? `Code ${del.code} will stop working.` : ''}
        onConfirm={() => { deleteCoupon(del.id); toast('Coupon deleted', 'info') }} />
    </>
  )
}
