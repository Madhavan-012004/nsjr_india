import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme.js'
import { cx } from './ui.jsx'

export default function ThemeToggle({ className, withLabel }) {
  const { dark, toggle } = useTheme()
  const Icon = dark ? Sun : Moon
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label}
      className={cx('flex items-center justify-center text-slate-700 transition hover:bg-brand-50 hover:text-brand-800', withLabel ? 'flex-col rounded-xl px-3 py-1.5' : 'h-10 w-10 rounded-full', className)}>
      <Icon size={withLabel ? 20 : 22} />
      {withLabel && <span className="mt-0.5 text-[11px] font-medium">{dark ? 'Light' : 'Dark'}</span>}
    </button>
  )
}
