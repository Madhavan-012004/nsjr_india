import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import BannerArt, { LIGHT_BANNERS } from './BannerArt.jsx'
import { cx } from './ui.jsx'

const DEFAULT = {
  festival: 'generic',
  title: 'Style for Every Story',
  subtitle: "Quality clothing for men, women & kids – made with love in Tamil Nadu",
  ctaText: 'Shop Now',
  ctaLink: '/shop/all',
  showText: true,
}

export default function HeroBanner({ campaign, preview = false }) {
  const c = campaign || DEFAULT
  const light = !c.imageDesktop && !c.imageMobile && LIGHT_BANNERS.has(c.festival)
  const hasImage = c.imageDesktop || c.imageMobile
  const Wrapper = preview ? 'div' : Link

  return (
    <div className="@container w-full">
    <Wrapper to={preview ? undefined : c.ctaLink || '/shop/all'} className="relative block aspect-[4/3] w-full overflow-hidden rounded-3xl bg-brand-900 @xl:aspect-[16/7] @4xl:aspect-[21/8]">
      {hasImage ? (
        <picture>
          {c.imageMobile && <source media="(max-width: 639px)" srcSet={c.imageMobile} />}
          <img src={c.imageDesktop || c.imageMobile} alt={c.title || c.name} className="h-full w-full object-cover" fetchPriority="high" />
        </picture>
      ) : (
        <BannerArt festival={c.festival} />
      )}
      {c.showText !== false && (
        <>
          <div className={cx('absolute inset-0', light ? 'bg-gradient-to-t from-white/85 via-white/30 to-transparent @xl:bg-gradient-to-r @xl:from-white/80 @xl:via-white/30' : 'bg-gradient-to-t from-black/80 via-black/35 to-transparent @xl:bg-gradient-to-r @xl:from-black/60 @xl:via-black/20')} />
          <div className="absolute inset-x-0 bottom-0 p-4 @sm:p-5 @xl:inset-y-0 @xl:flex @xl:max-w-[60%] @xl:flex-col @xl:justify-center @xl:p-10 @4xl:p-14">
            {c.name && campaign && (
              <span className={cx('mb-2 inline-block w-fit rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider', light ? 'bg-brand-800 text-white' : 'bg-gold-400 text-brand-900')}>
                {c.name}
              </span>
            )}
            <h2 className={cx('font-display text-2xl font-bold leading-tight @sm:text-3xl @3xl:text-4xl @5xl:text-5xl', light ? 'text-brand-900' : 'text-white')}>{c.title}</h2>
            {c.subtitle && <p className={cx('mt-1.5 line-clamp-2 max-w-md text-xs @sm:mt-2 @sm:text-sm @3xl:text-base', light ? 'text-slate-700' : 'text-white/85')}>{c.subtitle}</p>}
            {c.ctaText && (
              <span className={cx('mt-3 inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-lg @sm:mt-4 @sm:px-5 @sm:py-2.5 @sm:text-sm', light ? 'bg-brand-800 text-white' : 'bg-white text-brand-900')}>
                {c.ctaText} <ArrowRight size={16} />
              </span>
            )}
          </div>
        </>
      )}
    </Wrapper>
    </div>
  )
}
