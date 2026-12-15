import { useEffect, useRef, useState } from 'react'

let loading
function loadGsi() {
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = resolve
    s.onerror = () => { loading = null; s.remove(); reject(new Error('load failed')) }
    document.head.appendChild(s)
  })
  return loading
}

/** Official "Continue with Google" button. Shows a disabled placeholder until a Client ID is configured. */
export default function GoogleButton({ clientId, onCredential }) {
  const ref = useRef(null)
  const handler = useRef(onCredential)
  handler.current = onCredential
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!clientId) return
    let off = false
    loadGsi()
      .then(() => {
        if (off || !ref.current) return
        window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => handler.current(r.credential) })
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular',
          width: Math.min(ref.current.offsetWidth || 320, 400),
        })
      })
      .catch(() => setFailed(true))
    return () => { off = true }
  }, [clientId])

  if (!clientId || failed) {
    return (
      <div>
        <button type="button" disabled className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-400">
          <span className="text-base font-bold">G</span> Continue with Google
        </button>
        <p className="mt-1.5 text-center text-xs text-slate-400">
          {failed ? 'Could not load Google sign-in. Check your connection.' : 'Google sign-in is not set up yet.'}
        </p>
      </div>
    )
  }
  return <div ref={ref} className="flex min-h-11 w-full justify-center" />
}
