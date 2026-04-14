import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react'
import { ChevronDown, Globe, Menu as MenuIcon, X } from 'lucide-react'
import logo from '../../assets/logo-cropped.png'
import { useLanguage } from '../../contexts/LanguageContext'
import { CtaActionsMenu } from './CtaActionsMenu'
import { MobileMenu, type NavItem } from './MobileMenu'
import { NavLink } from './NavLink'
import { cn } from './cn'
import { onInPageHashClick } from '../../lib/scroll-in-root'

const languages: { code: 'fr' | 'en' | 'ar'; name: string; flag: string }[] = [
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'ar', name: 'العربية', flag: '🇲🇦' },
]

function useActiveSectionId(): string {
  const [id, setId] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') || 'accueil' : 'accueil',
  )

  const sync = useCallback(() => {
    const next = window.location.hash.replace(/^#/, '') || 'accueil'
    setId(next)
  }, [])

  useEffect(() => {
    sync()
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [sync])

  return id
}

export function Navbar() {
  const { t, language, setLanguage } = useLanguage()
  const activeId = useActiveSectionId()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768 && mobileOpen) setMobileOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [mobileOpen])

  const navItems: NavItem[] = useMemo(
    () => [
      { id: 'accueil', name: t('navbar.home'), href: '#accueil' },
      { id: 'apropos', name: t('navbar.about'), href: '#apropos' },
      { id: 'avis', name: t('navbar.reviews'), href: '#avis' },
      { id: 'services', name: t('navbar.services'), href: '#services' },
      { id: 'tarifs', name: t('navbar.pricing'), href: '#tarifs' },
    ],
    [t],
  )

  const currentLanguage = languages.find((l) => l.code === language) ?? languages[0]

  return (
    <>
      <header
        dir={language === 'ar' ? 'rtl' : 'ltr'}
        className={cn(
          'fixed left-0 right-0 top-0 isolate border-b backdrop-blur-md transition-[box-shadow,colors] duration-300',
          'border-white/15 bg-black/50 md:border-black/10 md:bg-[#ffffffc9]',
          mobileOpen ? 'z-[10050]' : 'z-[1000]',
          scrolled && 'shadow-[0_8px_28px_rgba(0,0,0,0.45)] md:shadow-[0_8px_28px_rgba(0,0,0,0.12)]',
        )}
        role="banner"
      >
        <div className="relative mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6 md:gap-6 md:py-4">
          {/* Logo */}
          <div className="flex min-w-0 flex-1 justify-start md:min-w-[200px]">
            <a
              href="#accueil"
              onClick={onInPageHashClick}
              className="flex min-w-0 max-w-[min(280px,46vw)] items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 md:focus-visible:ring-blue-400/80 md:max-w-[280px]"
              aria-label={t('navbar.logoAria')}
            >
              <img
                src={logo}
                alt={t('navbar.logoAlt')}
                width={280}
                height={90}
                decoding="async"
                className="block h-auto max-h-14 w-auto max-w-full shrink-0 object-contain sm:max-h-[76px] md:max-h-[76px]"
                style={{ marginTop: 20, marginInlineStart: 20 }}
              />
            </a>
          </div>

          {/* Center — desktop */}
          <nav
            className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block"
            aria-label={t('navbar.mainNav')}
          >
            <ul className="pointer-events-auto flex items-center gap-6 lg:gap-8">
              {navItems.map((item) => (
                <li key={item.id}>
                  <NavLink href={item.href} active={activeId === item.id} variant="desktop">
                    {item.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right — desktop */}
          <div className="hidden min-w-0 flex-1 items-center justify-end gap-2 md:flex md:gap-3">
            <Link
              to="/login"
              className="inline-flex shrink-0 items-center rounded-full border border-black/15 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {t('navbar.login')}
            </Link>
            <CtaActionsMenu t={t} variant="desktop" />

            <Menu as="div" className="relative z-[10070]">
              <MenuButton className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white/70 px-2.5 py-2 text-sm font-medium text-black transition hover:border-black/25 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <Globe className="h-4 w-4 text-black/80" aria-hidden />
                <span>{currentLanguage.flag}</span>
                <ChevronDown className="h-3.5 w-3.5 text-black/60" aria-hidden />
              </MenuButton>
              <MenuItems
                transition
                anchor="bottom end"
                modal={false}
                className="z-[10070] mt-2 min-w-[168px] rounded-xl border border-black/10 bg-white py-1 shadow-xl shadow-black/10 outline-none transition duration-200 ease-out [--anchor-gap:6px] data-[closed]:scale-95 data-[closed]:opacity-0"
              >
                {languages.map((lang) => (
                  <MenuItem key={lang.code}>
                    {({ focus }) => (
                      <button
                        type="button"
                        onClick={() => setLanguage(lang.code)}
                        className={cn(
                          'flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-black/90',
                          focus && 'bg-black/5',
                          language === lang.code && 'bg-red-500/10 font-semibold text-black',
                        )}
                      >
                        <span aria-hidden>{lang.flag}</span>
                        {lang.name}
                      </button>
                    )}
                  </MenuItem>
                ))}
              </MenuItems>
            </Menu>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            className="inline-flex shrink-0 items-center justify-center rounded-lg p-2.5 text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="site-mobile-menu"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? t('navbar.closeMenu') : t('navbar.openMenu')}
          >
            {mobileOpen ? <X className="h-6 w-6" aria-hidden /> : <MenuIcon className="h-6 w-6" aria-hidden />}
          </button>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        navItems={navItems}
        activeId={activeId}
        t={t}
        language={language}
        setLanguage={setLanguage}
      />
    </>
  )
}
