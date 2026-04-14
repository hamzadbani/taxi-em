import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../contexts/LanguageContext'
import './PwaInstallPrompt.css'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Chromium/Android “Add to Home screen” (iOS uses Share → Add to Home Screen). */
export function PwaInstallPrompt() {
  const { t } = useLanguage()
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const dismissedKey = 'em-taxi:pwa-install-dismissed'
  const stored = useRef(false)

  useEffect(() => {
    try {
      stored.current = sessionStorage.getItem(dismissedKey) === '1'
    } catch {
      stored.current = false
    }
    if (stored.current) setDismissed(true)
  }, [dismissedKey])

  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBip)
    return () => window.removeEventListener('beforeinstallprompt', onBip)
  }, [])

  const onInstall = useCallback(async () => {
    if (!deferred) return
    try {
      await deferred.prompt()
      await deferred.userChoice
    } catch {
      /* ignore */
    }
    setDeferred(null)
  }, [deferred])

  const onDismiss = useCallback(() => {
    setDismissed(true)
    setDeferred(null)
    try {
      sessionStorage.setItem(dismissedKey, '1')
    } catch {
      /* ignore */
    }
  }, [dismissedKey])

  if (dismissed || !deferred) return null

  return (
    <div className="pwa-install-banner" role="region" aria-label={t('pwa.installRegion')}>
      <div className="pwa-install-inner">
        <p className="pwa-install-title">{t('pwa.installTitle')}</p>
        <p className="pwa-install-desc">{t('pwa.installDesc')}</p>
        <div className="pwa-install-actions">
          <button type="button" className="pwa-install-btn pwa-install-btn-primary" onClick={onInstall}>
            {t('pwa.installButton')}
          </button>
          <button type="button" className="pwa-install-btn pwa-install-btn-ghost" onClick={onDismiss}>
            {t('pwa.dismiss')}
          </button>
        </div>
      </div>
    </div>
  )
}
