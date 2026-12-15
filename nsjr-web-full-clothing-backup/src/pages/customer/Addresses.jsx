import { useState } from 'react'
import { MapPin, Plus, Pencil, Trash2 } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import AddressForm, { formatAddress } from '../../components/AddressForm.jsx'
import { PageHeader, Button, Sheet, EmptyState, ConfirmSheet, Badge } from '../../components/ui.jsx'

export default function Addresses() {
  const { user, saveAddress, deleteAddress } = useStore()
  const { toast } = useToast()
  const [editing, setEditing] = useState(null) // null | {} | address
  const [del, setDel] = useState(null)

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader title="Saved Addresses" right={user.addresses.length > 0 && <Button size="sm" onClick={() => setEditing({})}><Plus size={16} /> Add</Button>} />
      {user.addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" text="Add an address for faster checkout." action={<Button onClick={() => setEditing({})}><Plus size={16} /> Add Address</Button>} />
      ) : (
        <div className="space-y-3">
          {user.addresses.map((a) => (
            <div key={a.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">{a.name} <Badge color="slate">{a.label}</Badge>{a.isDefault && <Badge color="green">Default</Badge>}</div>
                  <div className="mt-1 text-slate-600">{formatAddress(a)}</div>
                  <div className="text-slate-500">Mobile: {a.phone}</div>
                </div>
                <div className="flex shrink-0">
                  <button aria-label="Edit" onClick={() => setEditing(a)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Pencil size={16} /></button>
                  <button aria-label="Delete" onClick={() => setDel(a)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'Add address'}>
        {editing && <AddressForm initial={editing} defaults={{ name: user.name, phone: user.phone }} onSubmit={(a) => { saveAddress(a); setEditing(null); toast('Address saved') }} onCancel={() => setEditing(null)} />}
      </Sheet>
      <ConfirmSheet open={!!del} onClose={() => setDel(null)} danger title="Delete address?" text={del ? formatAddress(del) : ''} confirmText="Delete"
        onConfirm={() => { deleteAddress(del.id); toast('Address deleted', 'info') }} />
    </div>
  )
}
