import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useStore } from '../store/StoreContext.jsx'
import { DEFAULT_SETTINGS } from '../data/seed.js'

// Home banner shown when no campaign is running: flowing fabric ribbons in Deep Ambergin
// and Marigold (light), or a green aurora with crimson glow (dark). Colours are in index.css.

export default function DefaultHero() {
  const { db } = useStore()
  // A line left empty in the admin panel is simply not shown.
  const t = { ...DEFAULT_SETTINGS.hero, ...db.settings.hero }
  return (
    <section className="relative -mx-4 -mt-3 md:-mx-8 md:-mt-6">
      <div className="relative flex min-h-[560px] flex-col items-start px-6 pt-10 md:min-h-[clamp(480px,calc(100dvh-132px),680px)] md:justify-center md:px-16 md:pt-0 lg:px-24">
        {t.eyebrow && (
        <p className="hero-in flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.42em] text-brand-900 md:text-xs">
          {t.eyebrow} <span className="hero-line h-px w-10 bg-(--nav-accent)" />
        </p>
        )}
        <h2 className="mt-5 font-display text-[3.25rem] font-bold leading-[0.98] tracking-tight text-brand-900 sm:text-7xl lg:text-8xl">
          <span className="hero-in block [animation-delay:.12s] dark:uppercase dark:text-brand-600">{t.line1}</span>
          <span className="hero-in block [animation-delay:.24s] dark:uppercase">{t.line2}</span>
          {t.highlight && <span className="hero-in relative inline-block italic [animation-delay:.36s]">
            <span className="hero-line absolute inset-x-[-6px] bottom-[0.12em] h-[0.36em] bg-linear-to-r from-transparent via-gold-400/55 to-gold-400/10 dark:hidden" />
            <span className="relative pr-2">{t.highlight}</span>
          </span>}
        </h2>
        <p className="hero-in mt-5 max-w-sm [animation-delay:.5s] text-sm leading-6 text-slate-600 md:text-base md:leading-7">
          {t.subtitle}
        </p>
        <Link to="/shop/all" className="hero-in [animation-delay:.64s] group mt-7 inline-flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.24em] text-brand-900 dark:gap-3 dark:rounded-full dark:border dark:border-white/45 dark:px-7 dark:py-3.5 dark:hover:border-brand-600 dark:hover:text-brand-600">
          <span className="order-2 dark:order-1">{t.button || 'Shop now'}</span>
          <span className="order-1 flex h-12 w-12 items-center justify-center rounded-full border border-brand-900/40 transition group-hover:bg-brand-900 group-hover:text-white dark:order-2 dark:h-auto dark:w-auto dark:border-0 dark:group-hover:bg-transparent dark:group-hover:text-brand-600">
            <ArrowRight size={18} className="arrow-nudge" />
          </span>
        </Link>
      </div>
    </section>
  )
}
