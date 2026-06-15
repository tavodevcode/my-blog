import type { ComponentProps, ReactNode } from 'react'
import { TransitionLink } from '@/components/ui/transition-link'

// Fiel a Kfqg1 (inactivo) y tGju3 (activo con squiggle) del frame
// Components (gd7Nc). Estructura exacta en
// progress/explore_ui_core_components.md.

export interface NavLinkProps extends Omit<ComponentProps<typeof TransitionLink>, 'className'> {
  active?: boolean
  className?: string
  children: ReactNode
}

// Squiggle del estado activo: path 48×4 del .pen, stroke accent-primary,
// estirado al ancho del label (preserveAspectRatio="none").
function ActiveSquiggle () {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 48 4'
      preserveAspectRatio='none'
      className='motion-nav-squiggle h-1 w-full overflow-visible text-accent-primary'
      fill='none'
    >
      <path
        d='M2 2.2c12-1.4 30 1 44-0.6'
        stroke='currentColor'
        strokeWidth={2}
        strokeLinecap='round'
      />
    </svg>
  )
}

export function NavLink ({ active = false, className = '', children, ...rest }: NavLinkProps) {
  return (
    <TransitionLink
      aria-current={active ? 'page' : undefined}
      className={`motion-nav-link inline-flex flex-col items-center gap-[3px] font-body text-[15px] hover:text-text-primary ${
        active ? 'font-semibold text-text-primary' : 'text-text-secondary'
      } ${className}`.trim()}
      {...rest}
    >
      {children}
      {active && <ActiveSquiggle />}
    </TransitionLink>
  )
}
