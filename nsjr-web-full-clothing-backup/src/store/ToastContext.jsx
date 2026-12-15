import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CircleCheck, CircleX, Info } from 'lucide-react'

const ToastCtx = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-2), { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
  }, [])

  const value = useMemo(() => ({ toast }), [toast])
  const Icon = { success: CircleCheck, error: CircleX, info: Info }

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => {
          const I = Icon[t.type] || Info
          return (
            <div
              key={t.id}
              className={`animate-fade-up pointer-events-auto flex max-w-sm items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
                t.type === 'error' ? 'bg-rose-600' : t.type === 'info' ? 'bg-slate-800' : 'bg-brand-800'
              }`}
            >
              <I size={18} className="shrink-0" />
              <span>{t.message}</span>
            </div>
          )
        })}
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)
