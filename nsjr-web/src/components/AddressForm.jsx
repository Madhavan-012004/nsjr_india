import { useState } from 'react'
import { Button, Field, Input, Select, cx } from './ui.jsx'

const STATES = ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Puducherry', 'Maharashtra', 'Delhi', 'Gujarat', 'West Bengal', 'Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Odisha', 'Punjab', 'Haryana', 'Bihar', 'Assam', 'Goa', 'Other']

export const formatAddress = (a) => [a.line1, a.line2, a.city, `${a.state} – ${a.pincode}`].filter(Boolean).join(', ')

export function validateAddress(a) {
  const e = {}
  if (!a.name?.trim()) e.name = 'Enter the full name'
  if (!/^[6-9]\d{9}$/.test(a.phone || '')) e.phone = 'Enter a valid 10-digit mobile number'
  if (!a.line1?.trim()) e.line1 = 'Enter house / street details'
  if (!a.city?.trim()) e.city = 'Enter the city'
  if (!a.state) e.state = 'Select a state'
  if (!/^[1-9]\d{5}$/.test(a.pincode || '')) e.pincode = 'Enter a valid 6-digit PIN code'
  return e
}

export default function AddressForm({ initial, onSubmit, onCancel, submitText = 'Save Address', defaults = {} }) {
  const [a, setA] = useState({ label: 'Home', name: '', phone: '', line1: '', line2: '', city: '', state: 'Tamil Nadu', pincode: '', isDefault: false, ...defaults, ...initial })
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setA((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const errs = validateAddress(a)
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSubmit({ ...a, name: a.name.trim(), line1: a.line1.trim(), line2: a.line2.trim(), city: a.city.trim() })
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="flex gap-2">
        {['Home', 'Work', 'Other'].map((l) => (
          <button key={l} type="button" onClick={() => setA((x) => ({ ...x, label: l }))}
            className={cx('h-9 rounded-full border px-4 text-sm font-medium', a.label === l ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-200 text-slate-700')}>{l}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required error={errors.name}><Input autoComplete="name" value={a.name} onChange={set('name')} /></Field>
        <Field label="Mobile number" required error={errors.phone}><Input type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" value={a.phone} onChange={(e) => setA((x) => ({ ...x, phone: e.target.value.replace(/\D/g, '') }))} /></Field>
      </div>
      <Field label="House no., building, street" required error={errors.line1}><Input autoComplete="address-line1" value={a.line1} onChange={set('line1')} /></Field>
      <Field label="Area, landmark (optional)"><Input autoComplete="address-line2" value={a.line2} onChange={set('line2')} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="City" required error={errors.city}><Input autoComplete="address-level2" value={a.city} onChange={set('city')} /></Field>
        <Field label="PIN code" required error={errors.pincode}><Input inputMode="numeric" maxLength={6} autoComplete="postal-code" value={a.pincode} onChange={(e) => setA((x) => ({ ...x, pincode: e.target.value.replace(/\D/g, '') }))} /></Field>
      </div>
      <Field label="State" required error={errors.state}>
        <Select value={a.state} onChange={set('state')}>{STATES.map((s) => <option key={s}>{s}</option>)}</Select>
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={!!a.isDefault} onChange={set('isDefault')} /> Make this my default address
      </label>
      <div className="flex gap-3 pt-1">
        {onCancel && <Button variant="outline" block onClick={onCancel}>Cancel</Button>}
        <Button type="submit" block>{submitText}</Button>
      </div>
    </form>
  )
}
