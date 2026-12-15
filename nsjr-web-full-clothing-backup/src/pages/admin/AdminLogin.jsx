import { useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { ShieldCheck, Eye, EyeOff } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { Button, Field, Input, Logo } from '../../components/ui.jsx'

export default function AdminLogin() {
  const { isAdmin, adminLogin } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  if (isAdmin) return <Navigate to="/admin" replace />

  const submit = (e) => {
    e.preventDefault()
    const r = adminLogin(email, password)
    if (!r.ok) return setError(r.error)
    nav('/admin', { replace: true })
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-brand-900 via-brand-800 to-brand-600 p-4">
      <div className="animate-fade-up w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <Logo />
        <div className="mt-6 flex items-center gap-2 text-brand-700"><ShieldCheck size={20} /><span className="text-sm font-semibold">Super Admin Access</span></div>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Admin Login</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Email"><Input type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} required /></Field>
          <Field label="Password">
            <div className="relative">
              <Input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} className="pr-11" required />
              <button type="button" aria-label="Toggle password" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-slate-400">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </Field>
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          <Button type="submit" block size="lg">Login to Dashboard</Button>
        </form>
        {import.meta.env.DEV && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Local demo: the admin login is listed in <code>README.md</code> (Demo logins).</p>
        )}
        <Link to="/" className="mt-4 block text-center text-sm font-medium text-brand-600">← Back to store</Link>
      </div>
    </div>
  )
}
