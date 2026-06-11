import { Feather } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'

// Panel derecho de las pantallas auth (Auth Form Panel de WLzu1/c5vZ7X y de
// las pantallas de reset BBocL/c7b1zI/r4RbTx): logo crayon 36 + gusblog
// Playfair 26/700, badge opcional (Mail Mark de /check-email), heading
// Playfair 34/700 + sub Inter 14, toggle segmentado 360×44 (solo
// signin/signup), el formulario (children), divider "or" + Google secondary
// deshabilitado honesto (solo si hay googleLabel) y legal Geist 11
// configurable. Estructura exacta en progress/explore_auth_sign_in_up.md y
// progress/explore_auth_reset_password.md.

export type AuthRoute = 'signin' | 'signup'

export interface AuthFormPanelProps {
  heading: string
  subheading: string
  /** Pantalla activa del toggle Sign in / Create account; sin él no hay toggle (pantallas de reset). */
  active?: AuthRoute
  /** Label del botón de Google; sin él no se renderizan divider ni botón (pantallas de reset). */
  googleLabel?: string
  /** Slot entre el logo y el heading (p. ej. el Mail Mark 64 de /check-email). */
  badge?: ReactNode
  /** Nota legal Geist 11; por defecto los quiet terms de signin/signup. */
  legal?: string
  children: ReactNode
}

const DEFAULT_LEGAL = 'By continuing you agree to gusblog\'s quiet terms: be kind, write honestly, no noise.'

// Crayon circle del Logo Mark (misma geometry 32×32 del nav, aquí a 36px).
function AuthLogo () {
  return (
    <div className='flex items-center gap-2.5'>
      <span className='relative flex h-9 w-9 items-center justify-center'>
        <svg
          aria-hidden='true'
          viewBox='0 0 32 32'
          className='absolute inset-0 h-full w-full overflow-visible'
        >
          <path
            d='M16 2.2c7-0.7 13.5 4.8 13.8 13.3 0.2 8.5-5.8 14.7-14.1 14.3-7.7-0.3-13.5-5.8-13.3-14 0.2-7.8 6.6-13 13.6-13.6z'
            className='fill-accent-primary stroke-crayon'
            strokeWidth={1.5}
            strokeLinejoin='round'
          />
        </svg>
        <Feather aria-hidden='true' className='relative h-[18px] w-[18px] text-text-inverse' />
      </span>
      <span className='font-heading text-[26px] font-bold text-text-primary'>gusblog</span>
    </div>
  )
}

const TOGGLE_SEGMENTS: ReadonlyArray<{ route: AuthRoute, href: string, label: string }> = [
  { route: 'signin', href: '/signin', label: 'Sign in' },
  { route: 'signup', href: '/signup', label: 'Create account' },
]

// Auth Toggle 360×44: contenedor surface-card radius-full con outline
// crayon; los segmentos son navegación real entre /signin y /signup.
function AuthToggle ({ active }: { active: AuthRoute }) {
  return (
    <nav aria-label='Authentication' className='relative flex h-11 w-[360px] items-center rounded-full bg-surface-card p-1'>
      <CrayonFieldOutline />
      {TOGGLE_SEGMENTS.map((segment) => {
        const isActive = segment.route === active
        return (
          <Link
            key={segment.route}
            href={segment.href}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex h-full flex-1 items-center justify-center rounded-full font-body text-sm ${
              isActive ? 'bg-accent-primary font-semibold text-text-inverse' : 'text-text-muted'
            }`}
          >
            {segment.label}
          </Link>
        )
      })}
    </nav>
  )
}

function AuthDivider () {
  return (
    <div aria-hidden='true' className='flex w-[360px] items-center gap-3'>
      <span className='h-px flex-1 bg-border-subtle' />
      <span className='font-caption text-xs text-text-muted'>or</span>
      <span className='h-px flex-1 bg-border-subtle' />
    </div>
  )
}

export function AuthFormPanel ({ heading, subheading, active, googleLabel, badge, legal, children }: AuthFormPanelProps) {
  return (
    <section className='flex min-w-0 flex-1 flex-col items-center justify-center gap-5 px-10 py-16'>
      <AuthLogo />
      {badge}
      <div className='flex flex-col items-center gap-2 text-center'>
        <h1 className='font-heading text-[34px] font-bold text-text-primary'>{heading}</h1>
        <p className='font-body text-sm text-text-secondary'>{subheading}</p>
      </div>
      {active !== undefined && <AuthToggle active={active} />}
      {children}
      {googleLabel !== undefined && (
        <>
          <AuthDivider />
          <Button
            variant='secondary'
            disabled
            title='Google sign-in is not available yet'
            className='h-[42px] w-[360px]'
          >
            {googleLabel}
          </Button>
        </>
      )}
      <p className='w-[360px] text-center font-caption text-[11px] leading-normal text-text-muted'>
        {legal ?? DEFAULT_LEGAL}
      </p>
    </section>
  )
}
