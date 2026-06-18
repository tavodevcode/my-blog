import { Feather } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'
import { TransitionLink } from '@/components/ui/transition-link'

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
  /** Slot entre el logo y el heading (Mail Mark de /check-email, AuthPlate mobile). */
  badge?: ReactNode
  /** Nota legal Geist 11; por defecto los quiet terms de signin/signup. */
  legal?: string
  /** Tamaño del heading <768px: 28 en ksJo2/K06an, 26 en I9mwE/YPutl/B4FXp. */
  mobileHeadingSize?: 26 | 28
  /** Los frames mobile solo muestran la legal en YPutl/B4FXp; el resto la oculta <768px. */
  legalOnMobile?: boolean
  /** El divider "or" en <768px: ksJo2 lo dibuja, K06an no (false en /signup). */
  mobileDivider?: boolean
  children: ReactNode
}

// Crayon circle del Logo Mark (misma geometry 32×32 del nav, aquí a 36px;
// en mobile baja a 30 + Playfair 22, el "logo pequeño" de los frames ksJo2…).
function AuthLogo () {
  return (
    <div className='flex items-center gap-2.5 max-md:gap-2'>
      <span className='relative flex h-9 w-9 items-center justify-center max-md:h-[30px] max-md:w-[30px]'>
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
        <Feather aria-hidden='true' className='relative h-[18px] w-[18px] text-text-inverse max-md:h-[15px] max-md:w-[15px]' />
      </span>
      <span className='font-heading text-[26px] font-bold text-text-primary max-md:text-[22px]'>gusblog</span>
    </div>
  )
}

const TOGGLE_SEGMENTS: ReadonlyArray<{ route: AuthRoute, href: string, labelKey: 'toggleSignIn' | 'toggleCreateAccount' }> = [
  { route: 'signin', href: '/signin', labelKey: 'toggleSignIn' },
  { route: 'signup', href: '/signup', labelKey: 'toggleCreateAccount' },
]

// Auth Toggle 360×44: contenedor surface-card radius-full con outline
// crayon; los segmentos son navegación real entre /signin y /signup.
function AuthToggle ({ active }: { active: AuthRoute }) {
  const t = useTranslations('pages.auth')
  return (
    <nav aria-label={t('panelLabel')} className='relative flex h-11 w-[360px] items-center rounded-full bg-surface-card p-1 max-md:w-full'>
      <CrayonFieldOutline />
      {TOGGLE_SEGMENTS.map((segment) => {
        const isActive = segment.route === active
        return (
          <TransitionLink
            key={segment.route}
            href={segment.href}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex h-full flex-1 items-center justify-center rounded-full font-body text-sm ${
              isActive ? 'bg-accent-primary font-semibold text-text-inverse' : 'text-text-muted'
            }`}
          >
            {t(segment.labelKey)}
          </TransitionLink>
        )
      })}
    </nav>
  )
}

function AuthDivider ({ onMobile }: { onMobile: boolean }) {
  const t = useTranslations('pages.auth')
  return (
    <div
      aria-hidden='true'
      className={`flex w-[360px] items-center gap-3 ${onMobile ? 'max-md:w-full' : 'max-md:hidden'}`}
    >
      <span className='h-px flex-1 bg-border-subtle' />
      <span className='font-caption text-xs text-text-muted'>{t('or')}</span>
      <span className='h-px flex-1 bg-border-subtle' />
    </div>
  )
}

// Heading mobile por pantalla (clases literales: Tailwind no compone strings).
const MOBILE_HEADING_CLASS: Record<26 | 28, string> = {
  26: 'max-md:text-[26px]',
  28: 'max-md:text-[28px]',
}

export function AuthFormPanel ({
  heading,
  subheading,
  active,
  googleLabel,
  badge,
  legal,
  mobileHeadingSize = 28,
  legalOnMobile = false,
  mobileDivider = true,
  children,
}: AuthFormPanelProps) {
  const t = useTranslations('pages.auth')
  // Los frames mobile con toggle (ksJo2/K06an) no muestran subheading; las
  // pantallas de reset sí (sub 14 a 300w).
  const subheadingMobileClass = active !== undefined ? 'max-md:hidden' : 'max-md:max-w-[300px]'

  return (
    <section className='flex min-w-0 flex-1 flex-col items-center justify-center gap-5 px-10 py-16 max-md:justify-start max-md:gap-4 max-md:px-4 max-md:pb-6 max-md:pt-4'>
      <AuthLogo />
      {badge}
      <div className='flex flex-col items-center gap-2 text-center'>
        <h1 className={`font-heading text-[34px] font-bold text-text-primary ${MOBILE_HEADING_CLASS[mobileHeadingSize]}`}>
          {heading}
        </h1>
        <p className={`font-body text-sm text-text-secondary ${subheadingMobileClass}`}>{subheading}</p>
      </div>
      {active !== undefined && <AuthToggle active={active} />}
      {children}
      {googleLabel !== undefined && (
        <>
          <AuthDivider onMobile={mobileDivider} />
          <Button
            variant='secondary'
            disabled
            title={t('googleUnavailable')}
            className='h-[42px] w-[360px] max-md:w-full'
          >
            {googleLabel}
          </Button>
        </>
      )}
      <p
        className={`w-[360px] text-center font-caption text-[11px] leading-normal text-text-muted ${
          legalOnMobile ? 'max-md:w-full max-md:max-w-[300px]' : 'max-md:hidden'
        }`}
      >
        {legal ?? t('defaultLegal')}
      </p>
    </section>
  )
}
