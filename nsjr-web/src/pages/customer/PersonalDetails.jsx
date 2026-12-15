import { useState } from 'react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { PageHeader, Field, Input, Button } from '../../components/ui.jsx'

export default function PersonalDetails() {
  const { user, updateProfile, changePassword } = useStore()
  const { toast } = useToast()
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '' })
  const [pw, setPw] = useState({ old: '', next: '' })
  const [err, setErr] = useState({})

  const save = (e) => {
    e.preventDefault()
    const errs = {}
    if (f.name.trim().length < 2) errs.name = 'Enter your full name'
    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) errs.phone = 'Enter a valid 10-digit mobile number'
    setErr(errs)
    if (Object.keys(errs).length) return
    const r = updateProfile(f)
    toast(r.ok ? 'Profile updated' : r.error, r.ok ? 'success' : 'error')
  }
  const savePw = async (e) => {
    e.preventDefault()
    if (pw.next.length < 8) return toast('New password must be at least 8 characters', 'error')
    const r = await changePassword(pw.old, pw.next)
    toast(r.ok ? 'Password changed' : r.error, r.ok ? 'success' : 'error')
    if (r.ok) setPw({ old: '', next: '' })
  }

  return (
    <div className="animate-fade-up mx-auto max-w-xl">
      <PageHeader title="Personal Details" />
      <form onSubmit={save} className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70" noValidate>
        <Field label="Full name" error={err.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email" hint="Verified email – used to sign in"><Input type="email" value={f.email} disabled /></Field>
        <Field label="Mobile number (optional)" error={err.phone}><Input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} /></Field>
        <Button type="submit" block>Save Changes</Button>
      </form>
      <form onSubmit={savePw} className="mt-4 space-y-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
        <h3 className="font-semibold text-slate-900">{user.hasPassword ? 'Change Password' : 'Set a Password'}</h3>
        {user.hasPassword && <Field label="Current password"><Input type="password" autoComplete="current-password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} /></Field>}
        <Field label="New password"><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
        <Button type="submit" variant="outline" block disabled={(user.hasPassword && !pw.old) || !pw.next}>Update Password</Button>
      </form>
    </div>
  )
}
