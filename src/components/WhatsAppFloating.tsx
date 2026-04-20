import { useMemo } from 'react'
import { MessageCircle } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import './WhatsAppFloating.css'

const WHATSAPP_NUMBER = '212762728706'

export function WhatsAppFloating() {
  const { t } = useLanguage()
  const href = useMemo(() => {
    const text = encodeURIComponent(t('hero.whatsappMessage'))
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`
  }, [t])

  return (
    <a
      className="whatsapp-floating"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
    >
      <MessageCircle size={26} aria-hidden />
    </a>
  )
}

