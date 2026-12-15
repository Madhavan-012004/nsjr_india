/** Calls the auth server. Always resolves to { ok, error?, ...data }. */
export async function api(path, body, token) {
  try {
    const res = await fetch('/api/auth/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json()
    return res.ok ? { ok: true, ...data } : { ok: false, error: data.error || 'Something went wrong' }
  } catch {
    return { ok: false, error: 'Cannot reach the server. Please check that it is running.' }
  }
}
