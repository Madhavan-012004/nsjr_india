import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

const KEY = 'emerme.theme'
const listeners = new Set()
const isDark = () => document.documentElement.classList.contains('dark')

function apply(dark) {
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#171717' : '#3a0f34')
  listeners.forEach((fn) => fn())
}

// Follow a change made in another tab (e.g. admin panel and shop side by side)
window.addEventListener('storage', (e) => { if (e.key === KEY) apply(e.newValue === 'dark') })

/** Runs the theme change as one smooth reveal, where the browser supports it. */
function reveal(change, x, y) {
  const root = document.documentElement
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  root.style.setProperty('--reveal-x', `${x}px`)
  root.style.setProperty('--reveal-y', `${y}px`)
  root.classList.add('theme-switching') // stops buttons and links fading on their own
  const transition = document.startViewTransition(() => flushSync(change))
  transition.finished.finally(() => root.classList.remove('theme-switching'))
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark)
  const toggle = (event) => {
    const box = event?.currentTarget.getBoundingClientRect()
    reveal(() => apply(!dark), box ? box.x + box.width / 2 : window.innerWidth, box ? box.y + box.height / 2 : 0)
    try { localStorage.setItem(KEY, dark ? 'light' : 'dark') } catch { /* ignore */ }
  }
  return { dark, toggle }
}
