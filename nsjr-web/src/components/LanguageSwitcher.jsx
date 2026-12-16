import { Globe } from 'lucide-react'
import { useLang } from '../lib/i18n.jsx'
import { LANGUAGES } from '../lib/translations.js'

/** Compact language picker: English, Tamil, Hindi, Arabic, Urdu. */
export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useLang()
  return (
    <label className={`relative inline-flex h-10 items-center gap-1 rounded-full px-2 text-slate-700 hover:bg-brand-50 ${className}`}>
      <Globe size={18} aria-hidden="true" />
      <span className="sr-only">{t('Language')}</span>
      <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t('Language')}
        className="cursor-pointer appearance-none bg-transparent text-xs font-semibold outline-none">
        {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
      </select>
    </label>
  )
}
