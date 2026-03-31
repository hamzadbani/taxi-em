import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import logoFacture from '../assets/logo-facture.jpeg'
import { useLanguage } from '../contexts/LanguageContext'
import './Facture.css'

const SESSION_KEY = 'facture-authenticated'
const FALLBACK_EMAIL = 'em.taxi.maroc@gmail.com'
const FALLBACK_PASSWORD = 'EmTaxi@2025'
const AUTH_EMAIL = (import.meta.env.VITE_FACTURE_LOGIN_EMAIL || FALLBACK_EMAIL).trim()
const AUTH_PASSWORD = import.meta.env.VITE_FACTURE_LOGIN_PASSWORD || FALLBACK_PASSWORD
const IS_AUTH_CONFIGURED = AUTH_EMAIL.length > 0 && AUTH_PASSWORD.length > 0

type FactureFormData = {
  invoiceNumber: string
  issueDate: string
  clientName: string
  clientEmail: string
  clientPhone: string
  tripDate: string
  route: string
  details: string
  quantity: number
  unitPrice: number
}

const createInvoiceNumber = () => {
  const now = new Date()
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const timePart = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
  return `FAC-${datePart}-${timePart}`
}

const getTodayDate = () => new Date().toISOString().slice(0, 10)

const Facture = () => {
  const { t, language } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem(SESSION_KEY) === 'true')
  const [formData, setFormData] = useState<FactureFormData>({
    invoiceNumber: createInvoiceNumber(),
    issueDate: getTodayDate(),
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    tripDate: getTodayDate(),
    route: '',
    details: t('facture.defaultDetails'),
    quantity: 1,
    unitPrice: 0,
  })

  const total = useMemo(() => formData.quantity * formData.unitPrice, [formData.quantity, formData.unitPrice])
  const numberLocale = language === 'ar' ? 'ar-MA' : language === 'en' ? 'en-US' : 'fr-MA'

  const onLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!IS_AUTH_CONFIGURED) {
      setAuthError(t('facture.missingConfigError'))
      return
    }

    if (email.trim() === AUTH_EMAIL && password === AUTH_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, 'true')
      setIsAuthenticated(true)
      setAuthError('')
      return
    }

    setAuthError(t('facture.invalidCredentials'))
  }

  const onLogout = () => {
    sessionStorage.removeItem(SESSION_KEY)
    setIsAuthenticated(false)
    setEmail('')
    setPassword('')
  }

  const onPrint = () => {
    window.print()
  }

  if (!isAuthenticated) {
    return (
      <main className="facture-page">
        <section className="facture-login-card" aria-labelledby="facture-login-title">
          <img src={logoFacture} alt="EM Taxi Touristique" className="facture-login-logo" />
          <h1 id="facture-login-title">{t('facture.loginTitle')}</h1>
          <p>{t('facture.loginSubtitle')}</p>
          {!IS_AUTH_CONFIGURED && <p className="facture-error">{t('facture.missingEnvHint')}</p>}

          <form onSubmit={onLogin} className="facture-login-form">
            <label htmlFor="facture-email">{t('facture.emailLabel')}</label>
            <input
              id="facture-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={AUTH_EMAIL || t('facture.emailPlaceholder')}
              required
            />

            <label htmlFor="facture-password">{t('facture.passwordLabel')}</label>
            <input
              id="facture-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t('facture.passwordPlaceholder')}
              required
            />

            {authError && <p className="facture-error">{authError}</p>}

            <button type="submit" className="facture-primary-btn">{t('facture.loginButton')}</button>
            <Link to="/" className="facture-back-link">{t('facture.backToSite')}</Link>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="facture-page facture-page-auth">
      <section className="facture-controls no-print">
        <div>
          <h1>{t('facture.generatorTitle')}</h1>
          <p>{t('facture.generatorSubtitle')}</p>
        </div>
        <div className="facture-actions">
          <button type="button" className="facture-secondary-btn" onClick={onLogout}>{t('facture.logout')}</button>
          <button type="button" className="facture-primary-btn" onClick={onPrint}>{t('facture.printPdf')}</button>
        </div>
      </section>

      <section className="facture-layout">
        <form className="facture-form no-print" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="invoiceNumber">{t('facture.form.invoiceNumber')}</label>
          <input
            id="invoiceNumber"
            type="text"
            value={formData.invoiceNumber}
            onChange={(event) => setFormData((prev) => ({ ...prev, invoiceNumber: event.target.value }))}
          />

          <label htmlFor="issueDate">{t('facture.form.issueDate')}</label>
          <input
            id="issueDate"
            type="date"
            value={formData.issueDate}
            onChange={(event) => setFormData((prev) => ({ ...prev, issueDate: event.target.value }))}
          />

          <label htmlFor="clientName">{t('facture.form.clientName')}</label>
          <input
            id="clientName"
            type="text"
            value={formData.clientName}
            onChange={(event) => setFormData((prev) => ({ ...prev, clientName: event.target.value }))}
            placeholder={t('facture.form.clientNamePlaceholder')}
          />

          <label htmlFor="clientEmail">{t('facture.form.clientEmail')}</label>
          <input
            id="clientEmail"
            type="email"
            value={formData.clientEmail}
            onChange={(event) => setFormData((prev) => ({ ...prev, clientEmail: event.target.value }))}
            placeholder={t('facture.form.clientEmailPlaceholder')}
          />

          <label htmlFor="clientPhone">{t('facture.form.clientPhone')}</label>
          <input
            id="clientPhone"
            type="text"
            value={formData.clientPhone}
            onChange={(event) => setFormData((prev) => ({ ...prev, clientPhone: event.target.value }))}
            placeholder={t('facture.form.clientPhonePlaceholder')}
          />

          <label htmlFor="tripDate">{t('facture.form.tripDate')}</label>
          <input
            id="tripDate"
            type="date"
            value={formData.tripDate}
            onChange={(event) => setFormData((prev) => ({ ...prev, tripDate: event.target.value }))}
          />

          <label htmlFor="route">{t('facture.form.route')}</label>
          <input
            id="route"
            type="text"
            value={formData.route}
            onChange={(event) => setFormData((prev) => ({ ...prev, route: event.target.value }))}
            placeholder={t('facture.form.routePlaceholder')}
          />

          <label htmlFor="details">{t('facture.form.details')}</label>
          <textarea
            id="details"
            value={formData.details}
            onChange={(event) => setFormData((prev) => ({ ...prev, details: event.target.value }))}
            rows={4}
          />

          <label htmlFor="quantity">{t('facture.form.quantity')}</label>
          <input
            id="quantity"
            type="number"
            min={1}
            step={1}
            value={formData.quantity}
            onChange={(event) => setFormData((prev) => ({ ...prev, quantity: Number(event.target.value) || 1 }))}
          />

          <label htmlFor="unitPrice">{t('facture.form.unitPrice')}</label>
          <input
            id="unitPrice"
            type="number"
            min={0}
            step={1}
            value={formData.unitPrice}
            onChange={(event) => setFormData((prev) => ({ ...prev, unitPrice: Number(event.target.value) || 0 }))}
          />
        </form>

        <article className="invoice-preview print-zone" aria-label={t('facture.previewAria')}>
          <header className="invoice-header">
            <img src={logoFacture} alt="EM Taxi Touristique logo" className="invoice-logo" />
            <div className="invoice-company">
              <h2>EM Taxi Touristique</h2>
            </div>
          </header>

          <section className="invoice-meta">
            <div>
              <strong>{t('facture.invoiceLabel')}:</strong> {formData.invoiceNumber}
            </div>
            <div>
              <strong>{t('facture.dateLabel')}:</strong> {formData.issueDate}
            </div>
            <div>
              <strong>{t('facture.tripDateLabel')}:</strong> {formData.tripDate}
            </div>
          </section>

          <section className="invoice-customer">
            <h3>{t('facture.billTo')}</h3>
            <p>{formData.clientName || '-'}</p>
            <p>{formData.clientEmail || '-'}</p>
            <p>{formData.clientPhone || '-'}</p>
          </section>

          <table className="invoice-table">
            <thead>
              <tr>
                <th>{t('facture.table.description')}</th>
                <th>{t('facture.table.route')}</th>
                <th>{t('facture.table.quantity')}</th>
                <th>{t('facture.table.price')}</th>
                <th>{t('facture.table.total')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{formData.details || '-'}</td>
                <td>{formData.route || '-'}</td>
                <td>{formData.quantity}</td>
                <td>{formData.unitPrice.toLocaleString(numberLocale)} MAD</td>
                <td>{total.toLocaleString(numberLocale)} MAD</td>
              </tr>
            </tbody>
          </table>

          <footer className="invoice-footer">
            <p>{t('facture.thanks')}</p>
            <p className="invoice-total">
              <strong>{t('facture.totalAmount')}: {total.toLocaleString(numberLocale)} MAD</strong>
            </p>
            <div className="invoice-contact">
              <p>{t('facture.contact.phone')}: +212 7 62 72 87 06</p>
              <p>{t('facture.contact.email')}: em.taxi.maroc@gmail.com</p>
              <p>
                {t('facture.contact.website')}:{' '}
                <a href="https://em-taxi.com/" target="_blank" rel="noreferrer">
                  https://em-taxi.com/
                </a>
              </p>
              <p>
                {t('facture.contact.whatsapp')}:{' '}
                <a href="https://wa.me/212762728706?text=slt%20em%20taxi" target="_blank" rel="noreferrer">
                  https://wa.me/212762728706?text=slt%20em%20taxi
                </a>
              </p>
              <p>{t('facture.contact.address')}</p>
            </div>
          </footer>
        </article>
      </section>
    </main>
  )
}

export default Facture
