import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CtaActionsMenu } from './CtaActionsMenu'
import { NavLink } from './NavLink'
import { cn } from './cn'

export type NavItem = { name: string; href: string; id: string }

type MobileMenuProps = {
  open: boolean
  onClose: () => void
  navItems: NavItem[]
  activeId: string
  t: (key: string) => string
  language: 'fr' | 'en' | 'ar'
  setLanguage: (lang: 'fr' | 'en' | 'ar') => void
}

const languages: { code: 'fr' | 'en' | 'ar'; name: string; flag: string }[] = [
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'ar', name: 'العربية', flag: '🇲🇦' },
]

const listVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.05, delayChildren: 0.06 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, x: 28 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
  },
}

export function MobileMenu({
  open,
  onClose,
  navItems,
  activeId,
  t,
  language,
  setLanguage,
}: MobileMenuProps) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-[10060] md:hidden">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition duration-300 ease-out data-[closed]:opacity-0"
      />

      <div className="fixed inset-0 flex justify-end overflow-hidden">
        <DialogPanel
          id="site-mobile-menu"
          transition
          className={cn(
            'flex h-full w-full max-w-sm flex-col border-l border-white/10 bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900/98',
            'text-white shadow-[-12px_0_48px_rgba(0,0,0,0.55)] transition duration-300 ease-out',
            'data-[closed]:translate-x-full data-[closed]:opacity-0',
          )}
        >
          <DialogTitle className="sr-only">{t('navbar.menuTitle')}</DialogTitle>

          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <span className="text-sm font-semibold uppercase tracking-[0.2em] text-white">
              {t('navbar.menuHeading')}
            </span>
            <button
              type="button"
              onClick={() => onClose()}
              className="rounded-lg p-2 text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              aria-label={t('navbar.closeMenu')}
            >
              <span className="text-xl leading-none" aria-hidden>
                ×
              </span>
            </button>
          </div>

          <nav
            className="flex flex-1 flex-col overflow-y-auto px-4 pb-8 pt-6 text-white [&_a]:text-white"
            aria-label={t('navbar.mainNav')}
          >
            <motion.ul
              className="flex flex-col gap-1"
              variants={listVariants}
              initial="hidden"
              animate={open ? 'show' : 'hidden'}
            >
              {navItems.map((item) => (
                <motion.li key={item.id} variants={itemVariants}>
                  <NavLink
                    href={item.href}
                    active={activeId === item.id}
                    variant="mobile"
                    onClick={() => {
                      onClose()
                    }}
                  >
                    {item.name}
                  </NavLink>
                </motion.li>
              ))}
            </motion.ul>

            <motion.div
              className="mt-8 border-t border-white/10 pt-8"
              initial={{ opacity: 0, y: 12 }}
              animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.3, delay: 0.12 }}
            >
              <Link
                to="/login"
                onClick={() => onClose()}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3.5 text-center text-base font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
              >
                {t('navbar.login')}
              </Link>
              <CtaActionsMenu t={t} variant="mobile" onAfterPick={onClose} />
            </motion.div>

            <div className="mt-8 flex justify-center gap-2">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400',
                    language === lang.code
                      ? 'border-red-500/60 bg-red-500/15'
                      : 'border-white/15 hover:border-white/35 hover:bg-white/5',
                  )}
                  aria-label={lang.name}
                  aria-pressed={language === lang.code}
                >
                  {lang.flag}
                </button>
              ))}
            </div>
          </nav>
        </DialogPanel>
      </div>
    </Dialog>
  )
}
