import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react'
import { Link } from 'react-router-dom'
import { ChevronDown, Phone } from 'lucide-react'
import { cn } from './cn'

type CtaActionsMenuProps = {
  t: (key: string) => string
  variant: 'desktop' | 'mobile'
  className?: string
  onAfterPick?: () => void
}

export function CtaActionsMenu({ t, variant, className, onAfterPick }: CtaActionsMenuProps) {
  const after = (close: () => void) => {
    close()
    onAfterPick?.()
  }

  const itemRowLight =
    'flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black/90'

  /* Drawer mobile: pas de Menu flottant (overflow Dialog, focus trap) — boutons pleine largeur */
  if (variant === 'mobile') {
    const pick = () => onAfterPick?.()
    return (
      <div className={cn('flex w-full flex-col gap-3', className)}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
          {t('navbar.ctaSelectLabel')}
        </p>
        <Link
          to="/facture"
          onClick={pick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3.5 text-center text-base font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-white/90" aria-hidden />
          {t('navbar.generate')}
        </Link>
        <a
          href="#contact"
          onClick={pick}
          className="flex w-full items-center justify-center rounded-xl border-2 border-white/35 bg-transparent px-4 py-3.5 text-center text-base font-semibold text-white transition hover:border-white/55 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          {t('navbar.contact')}
        </a>
        <a
          href="tel:+212762728706"
          onClick={pick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-700 to-red-500 px-4 py-3.5 text-center text-base font-semibold text-white shadow-lg shadow-red-900/35 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
        >
          <Phone className="h-5 w-5 shrink-0" aria-hidden />
          {t('navbar.call')}
        </a>
      </div>
    )
  }

  return (
    <Menu as="div" className={cn(className)}>
      <MenuButton
        className={cn(
          'group inline-flex items-center justify-between gap-2 rounded-full border text-sm font-semibold shadow-sm transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
          'border-black/10 bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2.5 text-white shadow-blue-900/20 hover:brightness-105 lg:px-5 [&_span]:text-white',
        )}
        aria-label={t('navbar.ctaSelectAria')}
        aria-haspopup="menu"
      >
        <span>{t('navbar.ctaSelectLabel')}</span>
        <ChevronDown
          className="h-4 w-4 shrink-0 text-white/90 transition group-data-[open]:rotate-180"
          aria-hidden
        />
      </MenuButton>

      <MenuItems
        transition
        anchor="bottom end"
        modal={false}
        className="z-[10070] mt-1.5 min-w-[220px] origin-top rounded-xl border border-black/10 bg-white py-1 shadow-xl shadow-black/15 outline-none transition duration-200 ease-out [--anchor-gap:6px] data-[closed]:scale-95 data-[closed]:opacity-0"
      >
        <MenuItem>
          {({ focus, close }) => (
            <Link
              to="/facture"
              className={cn(itemRowLight, focus && 'bg-black/5')}
              onClick={() => after(close)}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-blue-500 to-blue-400" aria-hidden />
              {t('navbar.generate')}
            </Link>
          )}
        </MenuItem>
        <MenuItem>
          {({ focus, close }) => (
            <a
              href="#contact"
              className={cn(itemRowLight, focus && 'bg-black/5')}
              onClick={() => after(close)}
            >
              <span className="h-2 w-2 shrink-0 rounded-full border border-black/30" aria-hidden />
              {t('navbar.contact')}
            </a>
          )}
        </MenuItem>
        <MenuItem>
          {({ focus, close }) => (
            <a
              href="tel:+212762728706"
              className={cn(itemRowLight, focus && 'bg-black/5')}
              onClick={() => after(close)}
            >
              <Phone className="h-4 w-4 shrink-0 text-red-600" aria-hidden />
              {t('navbar.call')}
            </a>
          )}
        </MenuItem>
      </MenuItems>
    </Menu>
  )
}
