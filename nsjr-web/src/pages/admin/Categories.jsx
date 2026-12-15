import { useRef, useState } from 'react'
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, ImagePlus, X } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import ProductArt, { ProductImage } from '../../components/ProductArt.jsx'
import { Button, Field, Input, Sheet, Toggle, ConfirmSheet, cx } from '../../components/ui.jsx'
import { ART_TYPES } from '../../data/seed.js'
import { compressImage } from '../../lib/image.js'

const TINTS = ['#dbeafe', '#fce7f3', '#fef9c3', '#ffe4e6', '#dcfce7', '#e0e7ff', '#f1f5f9', '#ffedd5']

export default function Categories() {
  const { db, categories, saveCategory, deleteCategory, moveCategory } = useStore()
  const { toast } = useToast()
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const image = await compressImage(file, 700, 0.8)
      setEdit((x) => x && { ...x, image })
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setUploading(false)
    }
  }
  const count = (id) => db.products.filter((p) => p.categoryId === id || (p.collections || []).includes(id)).length

  const save = () => {
    if (!edit.name.trim()) return toast('Enter a category name', 'error')
    const r = saveCategory({ ...edit, name: edit.name.trim(), subcategories: edit.subText.split(',').map((s) => s.trim()).filter(Boolean), subText: undefined })
    if (!r.ok) return toast(r.error, 'error')
    toast('Category saved')
    setEdit(null)
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">Use the arrows to set the menu & homepage order</p>
        <Button onClick={() => setEdit({ name: '', subText: '', art: 'vest', tint: TINTS[0], active: true })}><Plus size={18} /> Add Category</Button>
      </div>
      <div className="space-y-2">
        {categories.map((c, i) => (
          <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200/70">
            <div className="flex flex-col">
              <button aria-label="Move up" disabled={i === 0} onClick={() => moveCategory(c.id, -1)} className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-25"><ArrowUp size={16} /></button>
              <button aria-label="Move down" disabled={i === categories.length - 1} onClick={() => moveCategory(c.id, 1)} className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-25"><ArrowDown size={16} /></button>
            </div>
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl" style={{ background: 'var(--art-bg)' }}><ProductImage image={c.image} art={c.art} color="#3a0f34" alt={c.name} /></div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-slate-900">{c.name}</div>
              <div className="text-xs text-slate-500">{count(c.id)} products{c.subcategories?.length ? ` · ${c.subcategories.join(', ')}` : ''}</div>
            </div>
            <Toggle checked={c.active} onChange={(v) => saveCategory({ ...c, active: v })} label="Active" />
            <button aria-label="Edit" onClick={() => setEdit({ ...c, subText: (c.subcategories || []).join(', ') })} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Pencil size={16} /></button>
            <button aria-label="Delete" onClick={() => setDel(c)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit Category' : 'Add Category'} footer={<Button block onClick={save}>Save Category</Button>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Category name" required><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Nightwear" /></Field>
            <Field label="Subcategories" hint="Separate with commas, e.g. Shirts, T-Shirts, Jeans"><Input value={edit.subText} onChange={(e) => setEdit({ ...edit, subText: e.target.value })} /></Field>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Photo</span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => fileRef.current.click()} aria-label={edit.image ? 'Change photo' : 'Upload photo'}
                  className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-brand-200 text-brand-700 hover:bg-brand-50">
                  {edit.image ? <img src={edit.image} alt="" className="h-full w-full object-cover" /> : <ImagePlus size={24} />}
                </button>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="soft" disabled={uploading} onClick={() => fileRef.current.click()}>{uploading ? 'Uploading…' : edit.image ? 'Change photo' : 'Upload photo'}</Button>
                    {edit.image && <Button size="sm" variant="ghost" onClick={() => setEdit({ ...edit, image: '' })}><X size={16} /> Remove</Button>}
                  </div>
                  <p className="text-xs text-slate-500">Square photos look best. Without a photo, the icon below is used.</p>
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = '' }} />
            </div>
            <div className={edit.image ? 'hidden' : ''}>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Icon</span>
              <div className="grid grid-cols-6 gap-2">
                {ART_TYPES.map((a) => <button key={a} type="button" aria-label={a} onClick={() => setEdit({ ...edit, art: a })} className={cx('aspect-square overflow-hidden rounded-xl ring-2', edit.art === a ? 'ring-brand-600' : 'ring-transparent')} style={{ background: edit.tint }}><ProductArt art={a} color="#3a0f34" /></button>)}
              </div>
            </div>
            <div className={edit.image ? 'hidden' : ''}>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Background</span>
              <div className="flex gap-2">{TINTS.map((t) => <button key={t} type="button" aria-label={t} onClick={() => setEdit({ ...edit, tint: t })} className={cx('h-9 w-9 rounded-full ring-2 ring-offset-2', edit.tint === t ? 'ring-brand-600' : 'ring-transparent')} style={{ background: t }} />)}</div>
            </div>
          </div>
        )}
      </Sheet>
      <ConfirmSheet open={!!del} onClose={() => setDel(null)} danger confirmText="Delete" title="Delete category?" text={del ? `"${del.name}" will be removed.` : ''}
        onConfirm={() => { const r = deleteCategory(del.id); toast(r.ok ? 'Category deleted' : r.error, r.ok ? 'info' : 'error') }} />
    </div>
  )
}
