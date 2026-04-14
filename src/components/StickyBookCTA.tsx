import { useCallback } from 'react'
import { useLanguage } from '../contexts/LanguageContext'
import { onInPageHashClick, scrollToHashHref } from '../lib/scroll-in-root'
import './StickyBookCTA.css'

/** Fixed mobile CTA → contact section (#root is the scroll container, not the document). */
export function StickyBookCTA() {
  const { t } = useLanguage()
  const onClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    onInPageHashClick(e)
  }, [])
  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      scrollToHashHref('#contact')
    }
  }, [])
  return (
    <a
      className="sticky-book-cta"
      href="#contact"
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {t('pwa.stickyBook')}
    </a>
  )
}
