import type { MouseEventHandler, ReactNode } from 'react'
import { cn } from './cn'
import { onInPageHashClick } from '../../lib/scroll-in-root'

type NavLinkProps = {
  href: string
  active: boolean
  children: ReactNode
  onClick?: MouseEventHandler<HTMLAnchorElement>
  variant?: 'desktop' | 'mobile'
}

export function NavLink({ href, active, children, onClick, variant = 'desktop' }: NavLinkProps) {
  const base =
    variant === 'desktop'
      ? 'relative py-2 text-sm font-medium tracking-wide text-black/80 transition-colors duration-300 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#ffffffc9]'
      : 'block rounded-xl px-4 py-3 text-lg font-medium text-white transition-colors duration-300 hover:bg-white/5 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400'

  const handleClick: MouseEventHandler<HTMLAnchorElement> = (e) => {
    onInPageHashClick(e)
    onClick?.(e)
  }

  return (
    <a
      href={href}
      onClick={handleClick}
      className={cn(
        base,
        variant === 'desktop' && 'group',
        active && variant === 'desktop' && 'font-semibold text-black',
        active && variant === 'mobile' && 'bg-white/10 text-white',
      )}
      aria-current={active ? 'page' : undefined}
    >
      {variant === 'desktop' && (
        <span
          className={cn(
            'absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-red-600 to-red-400 transition-transform duration-300 ease-out',
            active && 'scale-x-100',
            !active && 'group-hover:scale-x-100',
          )}
          aria-hidden
        />
      )}
      <span className={variant === 'desktop' ? 'relative z-10' : undefined}>{children}</span>
    </a>
  )
}
