import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Minus, Plus, Star, X } from 'lucide-react'
import { inr } from '../lib/format.js'

export const cx = (...a) => a.filter(Boolean).join(' ')

const BTN = {
  primary: 'bg-brand-800 text-white hover:bg-brand-700 active:bg-brand-900 shadow-sm shadow-brand-900/10',
  gold: 'bg-gold-400 text-brand-900 hover:bg-gold-300 active:bg-gold-500',
  outline: 'border border-brand-200 bg-white text-brand-800 hover:bg-brand-50',
  ghost: 'text-brand-800 hover:bg-brand-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  soft: 'bg-brand-50 text-brand-800 hover:bg-brand-100',
  white: 'bg-white text-brand-900 hover:bg-brand-50',
}
const SIZE = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4 text-sm', lg: 'h-12 px-5 text-base' }

export function Button({ variant = 'primary', size = 'md', className, as: As = 'button', block, ...props }) {
  const C = As
  return (
    <C
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        BTN[variant], SIZE[size], block && 'w-full', className,
      )}
      {...(As === 'button' && !props.type ? { type: 'button' } : {})}
      {...props}
    />
  )
}

export function IconButton({ className, label, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 active:bg-slate-200', className)} {...props} />
  )
}

export function Field({ label, error, hint, children, className, required }) {
  return (
    <label className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </span>
      )}
      {children}
      {error ? <span className="mt-1 block text-xs text-rose-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  )
}

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 disabled:bg-slate-50'
export const Input = ({ className, ...p }) => <input className={cx(inputCls, className)} {...p} />
export const Textarea = ({ className, ...p }) => <textarea className={cx(inputCls, 'min-h-24', className)} {...p} />
export const Select = ({ className, children, ...p }) => (
  <select className={cx(inputCls, 'select-arrow appearance-none pr-9', className)} {...p}>
    {children}
  </select>
)

export function Toggle({ checked, onChange, label, className }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition', checked ? 'bg-brand-600' : 'bg-slate-300', className)}>
      <span className={cx('inline-block h-5 w-5 rounded-full bg-white shadow transition', checked ? 'translate-x-5.5' : 'translate-x-0.5')} />
    </button>
  )
}

const BADGE = {
  brand: 'bg-brand-100 text-brand-800',
  green: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-rose-100 text-rose-700',
  blue: 'bg-sky-100 text-sky-800',
  slate: 'bg-slate-100 text-slate-700',
  gold: 'bg-gold-400 text-brand-900',
}
export const Badge = ({ color = 'brand', className, ...p }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', BADGE[color], className)} {...p} />
)

export const STATUS_COLOR = { Pending: 'amber', Processing: 'blue', Shipped: 'brand', Delivered: 'green', Cancelled: 'red' }
export const PAYMENT_LABEL = {
  paid: ['Paid', 'green'], unpaid: ['Payment pending', 'amber'], failed: ['Payment failed', 'red'],
  cod: ['Cash on Delivery', 'slate'], refunded: ['Refunded', 'blue'], cancelled: ['Cancelled', 'slate'],
}
export const StatusBadge = ({ status }) => <Badge color={STATUS_COLOR[status] || 'slate'}>{status}</Badge>
export const PaymentBadge = ({ status }) => {
  const [l, c] = PAYMENT_LABEL[status] || [status, 'slate']
  return <Badge color={c}>{l}</Badge>
}

export function Card({ className, ...p }) {
  return <div className={cx('rounded-2xl border border-ice bg-white', className)} {...p} />
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="animate-fade-up flex flex-col items-center px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-500">
          <Icon size={36} strokeWidth={1.6} />
        </div>
      )}
      <h3 className="font-display text-2xl font-bold text-brand-900">{title}</h3>
      {text && <p className="mt-1 max-w-xs text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Mobile: bottom sheet. Desktop: centered dialog. */
export function Sheet({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('animate-sheet md:animate-fade-up relative flex max-h-[90dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl md:rounded-3xl', wide ? 'md:max-w-3xl' : 'md:max-w-lg')}>
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 md:hidden" />
        <div className="flex items-center justify-between px-5 pb-2 pt-3 md:pt-5">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <IconButton label="Close" onClick={onClose}><X size={20} /></IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="pb-safe border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmSheet({ open, onClose, onConfirm, title, text, confirmText = 'Confirm', danger }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}
      footer={
        <div className="flex gap-3">
          <Button variant="outline" block onClick={onClose}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} block onClick={() => { onConfirm(); onClose() }}>{confirmText}</Button>
        </div>
      }>
      <p className="text-sm text-slate-600">{text}</p>
    </Sheet>
  )
}

export function QtyStepper({ value, onChange, min = 1, max = 99, size = 'md' }) {
  const h = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
      <button type="button" aria-label="Decrease quantity" className={cx(h, 'flex items-center justify-center text-slate-700 disabled:opacity-30')} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={16} />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="Increase quantity" className={cx(h, 'flex items-center justify-center text-slate-700 disabled:opacity-30')} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={16} />
      </button>
    </div>
  )
}

export function Price({ price, mrp, size = 'md', className }) {
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0
  const big = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl' }[size]
  return (
    <div className={cx('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span className={cx('font-bold text-slate-900 tabular-nums', big)}>{inr(price)}</span>
      {off > 0 && (
        <>
          <span className="text-xs text-slate-400 line-through tabular-nums">{inr(mrp)}</span>
          <span className="text-xs font-semibold text-emerald-600">{off}% off</span>
        </>
      )}
    </div>
  )
}

export function Rating({ value, count, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1 text-xs text-slate-600', className)}>
      <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 font-semibold text-white">
        {Number(value).toFixed(1)} <Star size={10} fill="currentColor" />
      </span>
      {count !== undefined && <span>({count})</span>}
    </span>
  )
}

export function Logo({ compact, light, className }) {
  return (
    <Link to="/" className={cx('flex items-center gap-2', className)} aria-label="EMERME INDIA home">
      <svg viewBox="0 0 48 32" className={cx('shrink-0', compact ? 'h-7 w-10' : 'h-8 w-12')} aria-hidden="true">
        <path d="M24 4a4 4 0 0 1 4 4c0 1.9-1.4 2.9-2.6 3.7-.8.5-1.4 1-1.4 1.9v1.3l18.6 11.3c1.3.8.7 2.8-.8 2.8H6.2c-1.5 0-2.1-2-.8-2.8L24 14.9"
          fill="none" style={{ stroke: light ? 'var(--hero-accent)' : 'var(--logo)' }} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="leading-none">
        <span className={cx('block font-display font-bold tracking-wide', compact ? 'text-lg' : 'text-xl', light ? 'text-white' : 'text-brand-900')}>EMERME INDIA</span>
        {!compact && <span className={cx('mt-0.5 block text-[10px] font-medium uppercase tracking-[0.18em]', light ? 'text-brand-200' : 'text-slate-500')}>Garments & Innerwear</span>}
      </span>
    </Link>
  )
}

/** Page banner: the same ribbons and serif headline as the home page. Sticky and compact on phones. */
export function PageHeader({ title, eyebrow = 'EMERME INDIA', subtitle, right, back = true, className }) {
  const nav = useNavigate()
  return (
    <div className={cx('sticky top-0 z-20 -mx-4 mb-4 border-b border-ice bg-(--hero-bg) md:border-0 md:bg-transparent md:relative md:top-auto md:z-0 md:-mx-8 md:mb-8', className)}>
      <div className="relative flex items-center gap-2 px-4 py-3 md:min-h-40 md:px-16 md:py-8 lg:px-24">
        {back && (
          <IconButton label="Go back" className="-ml-2 md:hidden" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}>
            <ArrowLeft size={20} />
          </IconButton>
        )}
        <div className="min-w-0 flex-1">
          <p className="mb-2 hidden items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.36em] text-brand-900 md:flex">
            {eyebrow} <span className="h-px w-10 bg-(--nav-accent)" />
          </p>
          <h1 className="truncate font-display text-xl font-bold text-brand-900 md:text-5xl md:leading-tight">{title}</h1>
          {subtitle && <p className="truncate text-sm text-slate-600 md:mt-1">{subtitle}</p>}
        </div>
        {right}
      </div>
    </div>
  )
}

export function SectionTitle({ title, eyebrow, to, linkText = 'View all', className }) {
  return (
    <div className={cx('mb-4 flex items-end justify-between gap-3 md:mb-6', className)}>
      <div>
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">{eyebrow}</p>}
        <h2 className="font-display text-xl font-bold text-brand-900 md:text-3xl">{title}</h2>
      </div>
      {to && <Link to={to} className="shrink-0 border-b border-brand-300 pb-0.5 text-sm font-semibold text-brand-700 transition hover:border-brand-800 hover:text-brand-900">{linkText}</Link>}
    </div>
  )
}

export const Spinner = ({ className }) => (
  <span className={cx('inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent', className)} />
)
