import { useLanguage } from '../contexts/LanguageContext'
import './StickyBookCTA.css'

/** Fixed mobile CTA → #contact (safe-area aware, ≥48px touch). */
export function StickyBookCTA() {
  const { t } = useLanguage()
  return (
    <a className="sticky-book-cta" href="#contact">
      {t('pwa.stickyBook')}
    </a>
  )
}
