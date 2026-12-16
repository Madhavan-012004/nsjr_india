import { useT } from '../../lib/i18n.jsx'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft, MailCheck } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import GoogleButton from '../../components/GoogleButton.jsx'
import { Button, Field, Input, Logo, Spinner, cx } from '../../components/ui.jsx'
import { api } from '../../lib/api.js'

const EMPTY = { name: '', email: '', password: '', code: '' }

export default function Login({ mode = 'login' }) {
  const tr = useT()
  const isSignup = mode === 'signup'
  const { user, isAdmin, signIn, adminLogin } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const raw = params.get('next') || '/'
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'

  const [step, setStep] = useState('form') // form | otp | forgot | reset
  const [f, setF] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [config, setConfig] = useState({ googleClientId: '', mail: '' })
  const [wait, setWait] = useState(0)

  useEffect(() => { api('config').then((r) => r.ok && setConfig(r)) }, [])
  useEffect(() => { setStep('form'); setErrors({}); setFormError('') }, [mode])
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  if (isAdmin) return <Navigate to="/admin" replace />
  if (user) return <Navigate to={next} replace />

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); setFormError('') }
  const emailOk = /^\S+@\S+\.\S+$/.test(f.email.trim())

  const finish = (r) => {
    const u = signIn(r)
    toast(`Welcome, ${u.name.split(' ')[0]}!`)
    nav(u.isAdmin ? '/admin' : next, { replace: true })
  }

  const run = async (path, body, onOk) => {
    setBusy(true)
    setFormError('')
    const r = await api(path, body)
    setBusy(false)
    if (!r.ok) return setFormError(r.error)
    onOk(r)
  }

  const validate = (rules) => {
    const e = {}
    if (rules.includes('name') && f.name.trim().length < 2) e.name = 'Enter your full name'
    if (rules.includes('email') && !emailOk) e.email = 'Enter a valid email address'
    if (rules.includes('password') && !f.password) e.password = 'Enter your password'
    if (rules.includes('newPassword') && f.password.length < 8) e.password = 'Use at least 8 characters'
    if (rules.includes('code') && !/^\d{6}$/.test(f.code)) e.code = 'Enter the 6-digit code'
    setErrors(e)
    return !Object.keys(e).length
  }

  const codeSent = (to) => () => { setStep(to); setWait(60); setF((x) => ({ ...x, code: '' })) }

  const submit = (e) => {
    e.preventDefault()
    if (step === 'otp') {
      if (validate(['code'])) run('signup/verify', { email: f.email, code: f.code }, finish)
    } else if (step === 'forgot') {
      if (validate(['email'])) run('forgot/start', { email: f.email }, (r) => { setF((x) => ({ ...x, password: '' })); codeSent('reset')(r) })
    } else if (step === 'reset') {
      if (validate(['code', 'newPassword'])) run('forgot/verify', { email: f.email, code: f.code, password: f.password }, finish)
    } else if (isSignup) {
      if (validate(['name', 'email', 'newPassword'])) run('signup/start', f, codeSent('otp'))
    } else if (validate(['email', 'password'])) {
      // The Super Admin can sign in from this page too
      if (adminLogin(f.email, f.password).ok) return nav('/admin', { replace: true })
      run('login', { email: f.email, password: f.password }, finish)
    }
  }

  const resend = () =>
    step === 'otp' ? run('signup/start', f, codeSent('otp')) : run('forgot/start', { email: f.email }, codeSent('reset'))

  const codeStep = step === 'otp' || step === 'reset'
  const title = { form: isSignup ? 'Create your account' : 'Welcome back!', otp: 'Verify your email', forgot: 'Forgot password', reset: 'Set a new password' }[step]
  const subtitle = {
    form: isSignup ? "We'll email you a code to verify your address." : 'Login with Google or your email.',
    otp: `Enter the 6-digit code sent to ${f.email}`,
    forgot: 'Enter your email and we will send you a code.',
    reset: `If an account exists for ${f.email}, a code has been sent.`,
  }[step]
  const q = params.toString() ? '?' + params : ''

  const passwordField = (label, autoComplete) => (
    <Field label={label} error={errors.password}>
      <div className="relative">
        <Input type={show ? 'text' : 'password'} autoComplete={autoComplete} value={f.password} onChange={set('password')} className="pr-11" />
        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-slate-400">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </Field>
  )

  return (
    <div className="relative -mx-4 -mb-6 min-h-dvh px-4 md:-mx-8">
      <div className="animate-fade-up relative mx-auto flex max-w-md flex-col py-4 md:py-12">
        <button onClick={() => (step === 'form' ? nav(-1) : setStep('form'))} aria-label={tr('Go back')} className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100 md:hidden"><ArrowLeft size={20} /></button>
        <div className="mt-2 flex justify-center"><Logo /></div>
        <div className="mt-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
          {step === 'form' && (
            <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
              <Link to={`/login${q}`} replace className={cx('rounded-lg py-2 text-center transition', !isSignup ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500')}>{tr('Login')}</Link>
              <Link to={`/signup${q}`} replace className={cx('rounded-lg py-2 text-center transition', isSignup ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500')}>{tr('Sign up')}</Link>
            </div>
          )}
          {codeStep && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><MailCheck size={24} /></div>}
          <h1 className="font-display text-3xl font-bold text-brand-900">{title}</h1>
          <p className="mt-1 break-words text-sm text-slate-500">{subtitle}</p>

          {step === 'form' && (
            <>
              <div className="mt-5"><GoogleButton clientId={config.googleClientId} onCredential={(credential) => run('google', { credential }, finish)} /></div>
              <div className="my-4 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />{tr('or use email')}<span className="h-px flex-1 bg-slate-200" /></div>
            </>
          )}

          {codeStep && config.mail === 'console' && import.meta.env.DEV && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Email is not set up yet, so the code is printed in the terminal running the server.</p>
          )}

          <form onSubmit={submit} className={cx('space-y-4', step !== 'form' && 'mt-5')} noValidate>
            {step === 'form' && isSignup && <Field label={tr('Full name')} error={errors.name}><Input autoComplete="name" value={f.name} onChange={set('name')} /></Field>}
            {(step === 'form' || step === 'forgot') && <Field label={tr('Email address')} error={errors.email}><Input type="email" inputMode="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>}
            {codeStep && (
              <Field label={tr('Verification code')} error={errors.code}>
                <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={f.code} onChange={(e) => set('code')({ target: { value: e.target.value.replace(/\D/g, '') } })} className="text-center text-xl font-bold tracking-[0.5em]" autoFocus />
              </Field>
            )}
            {step === 'form' && passwordField('Password', isSignup ? 'new-password' : 'current-password')}
            {step === 'reset' && passwordField('New password', 'new-password')}
            {step === 'form' && !isSignup && (
              <div className="-mt-2 text-right"><button type="button" onClick={() => { setStep('forgot'); setErrors({}); setFormError('') }} className="text-sm font-semibold text-brand-600">{tr('Forgot password?')}</button></div>
            )}
            {formError && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
            <Button type="submit" block size="lg" disabled={busy}>
              {busy ? <Spinner /> : { form: isSignup ? 'Send verification code' : 'Login', otp: 'Verify & create account', forgot: 'Send code', reset: 'Reset password' }[step]}
            </Button>
          </form>

          {codeStep && (
            <div className="mt-4 flex justify-between text-sm">
              <button type="button" onClick={() => setStep('form')} className="font-medium text-slate-500">{tr('Change email')}</button>
              <button type="button" disabled={wait > 0 || busy} onClick={resend} className="font-semibold text-brand-600 disabled:text-slate-400">{wait > 0 ? `Resend in ${wait}s` : 'Resend code'}</button>
            </div>
          )}
          {step === 'forgot' && <button type="button" onClick={() => setStep('form')} className="mt-4 w-full text-sm font-medium text-slate-500">{tr('Back to login')}</button>}
        </div>
        <p className="mt-5 text-center text-xs text-slate-500">By continuing, you agree to our <Link to="/info/terms" className="underline">Terms</Link> and <Link to="/info/privacy" className="underline">{tr('Privacy Policy')}</Link>.</p>
      </div>
    </div>
  )
}
