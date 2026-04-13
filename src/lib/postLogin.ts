export type LoginSuccess = {
  token: string
  token_type: string
  expires_in: number
}

export async function postDispatchLogin(
  email: string,
  password: string,
): Promise<LoginSuccess> {
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
  const url = base ? `${base}/api/login` : '/api/login'
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const text = await res.text()
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {}

  if (!res.ok) {
    const msg =
      typeof data.message === 'string' ? data.message : 'Login failed'
    throw new Error(msg)
  }

  if (!data.token || typeof data.token !== 'string') {
    throw new Error('Invalid response from server')
  }

  return data as unknown as LoginSuccess
}
