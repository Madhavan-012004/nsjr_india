import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANGUAGES, translate } from './translations.js'

const KEY = 'emerme.lang'
const Ctx = createContext({ lang: 'en', setLang: () => {}, t: (x) => x })

const initial = () => {
  try {
    const saved = localStorage.getItem(KEY)
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'en'
  } catch { return 'en' }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initial)
  const setLang = useCallback((code) => {
    setLangState(code)
    try { localStorage.setItem(KEY, code) } catch { /* private mode */ }
  }, [])
  useEffect(() => {
    const l = LANGUAGES.find((x) => x.code === lang)
    document.documentElement.lang = lang
    document.documentElement.dir = l.dir // Arabic and Urdu read right to left
  }, [lang])
  const value = useMemo(() => ({ lang, setLang, t: (text) => translate(lang, text) }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useLang = () => useContext(Ctx)
export const useT = () => useContext(Ctx).t
