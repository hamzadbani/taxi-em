import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import { setStoredJwt } from '../lib/authStorage'
import { postDispatchLogin } from '../lib/postLogin'
import './DispatchLogin.css'

/** Marketing + login on Vite dev port (default :5173); Vite proxies `/dashboard` → Next dev (:3001). */
function dispatchEntryUrl(): string {
  if (typeof window === 'undefined') return '/dashboard'
  return `${window.location.origin}/dashboard`
}

const defaultDispatchEmail =
  (import.meta.env.VITE_FACTURE_LOGIN_EMAIL as string | undefined)?.trim() ?? ''

export default function DispatchLogin() {
  const { t, language } = useLanguage()
  const [email, setEmail] = useState(defaultDispatchEmail)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { token } = await postDispatchLogin(email.trim(), password)
      setStoredJwt(token)
      window.location.assign(dispatchEntryUrl())
    } catch (e) {
      setError(e instanceof Error ? e.message : t('dispatchLogin.error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="dispatch-login" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="dispatch-login-card">
        <h1>{t('dispatchLogin.title')}</h1>
        <p>{t('dispatchLogin.subtitle')}</p>
        <form className="dispatch-login-form" onSubmit={onSubmit}>
          <label htmlFor="dispatch-login-email">{t('dispatchLogin.emailLabel')}</label>
          <input
            id="dispatch-login-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />

          <label htmlFor="dispatch-login-password">{t('dispatchLogin.passwordLabel')}</label>
          <input
            id="dispatch-login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="dispatch-login-error">{error}</p>}

          <div className="dispatch-login-actions">
            <button
              type="submit"
              className="dispatch-login-submit"
              disabled={submitting}
            >
              {submitting ? '…' : t('dispatchLogin.submit')}
            </button>
            <Link to="/" className="dispatch-login-back">
              {t('dispatchLogin.backHome')}
            </Link>
          </div>
        </form>
      </div>
    </main>
  )
}
