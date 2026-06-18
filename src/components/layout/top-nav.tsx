'use client'

import { Feather, Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'
import { CrayonCircle } from '@/components/ui/crayon-circle'
import { LanguageSwitcher } from '@/components/ui/language-switcher'
import { NavLink } from '@/components/ui/nav-link'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { TransitionLink } from '@/components/ui/transition-link'
import { WavyRule } from '@/components/ui/wavy-rule'
import { usePathname } from '@/i18n/navigation'

// Fiel al componente Top Nav `wcsxw` del .pen: padding 20/64, space-between,
// logo (Crayon Circle dsK0V + quill + gusblog), links con squiggle activo,
// Search Pill h7Y7mK y Nav Wavy Rule gtefR. Estructura exacta en
// progress/explore_top_nav_footer_layout.md.
//
// i18n (feature 56): los labels salen de useTranslations('nav') y el active-state
// usa el usePathname LOCALE-AWARE de next-intl (path SIN prefijo), así los hrefs
// de NAV_ITEMS (sin prefijo) matchean sin tocarlos. El LanguageSwitcher (es↔en)
// va junto al ThemeToggle.

export interface TopNavUser {
  name: string
  /** Los usuarios recién registrados no tienen avatar (trigger → null). */
  avatarUrl: string | null
}

export interface TopNavProps {
  /**
   * Usuario de la sesión (lo lee el layout (main) server-side desde la f8).
   * Sin usuario: Sign in / Get started. Con usuario: Write + avatar con
   * stroke crayon, que es un botón con menú accesible mínimo (Sign out).
   */
  user?: TopNavUser | null
  /**
   * Override del pathname para showcases (/styleguide) donde se quiere
   * forzar un link activo. Por defecto se usa `usePathname()`.
   */
  currentPath?: string
}

interface NavItem {
  /** Clave i18n del label dentro del namespace `nav`. */
  labelKey: 'stories' | 'topics' | 'authors' | 'about'
  href: string
  /** Prefijo de detalle que también activa el link (p. ej. /topic/[slug]). */
  sectionPrefix?: string
}

const NAV_ITEMS: readonly NavItem[] = [
  { labelKey: 'stories', href: '/' },
  { labelKey: 'topics', href: '/topics', sectionPrefix: '/topic/' },
  { labelKey: 'authors', href: '/authors', sectionPrefix: '/author/' },
  { labelKey: 'about', href: '/about' },
]

function isActive (pathname: string, item: NavItem) {
  if (pathname === item.href) return true
  return item.sectionPrefix !== undefined && pathname.startsWith(item.sectionPrefix)
}

// Crayon Search Outline XOMwU: path del .pen (viewBox 320×44) estirado al
// tamaño del pill (preserveAspectRatio="none").
function CrayonSearchOutline () {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 320 44'
      preserveAspectRatio='none'
      className='pointer-events-none absolute inset-0 h-full w-full overflow-visible text-crayon'
      fill='none'
    >
      <path
        d='M22 3c68-1.5 208 1 276-0.5 12-0.5 19 6.5 18.5 19.5-0.5 11-6.5 19.5-19.5 19-67 2.5-202-0.5-273 1-12 0.6-20.5-6-20-19.5 0.4-12.5 7-18.9 18-19.5z'
        stroke='currentColor'
        strokeWidth={1.2}
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}

// Search Pill h7Y7mK (170×38): en la f3 es un enlace a /search; la búsqueda
// real llega en la feature 14.
function SearchPill () {
  const t = useTranslations('nav')
  return (
    <TransitionLink
      href='/search'
      className='relative flex h-[38px] w-[170px] items-center gap-2 rounded-full bg-surface-card px-4'
    >
      <CrayonSearchOutline />
      <Search aria-hidden='true' className='h-[15px] w-[15px] text-text-muted' />
      <span className='font-caption text-[13px] text-text-muted'>{t('searchStoriesPlaceholder')}</span>
    </TransitionLink>
  )
}

export function TopNav ({ user = null, currentPath }: TopNavProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const activePath = currentPath ?? pathname

  return (
    // Sin bg propio: el fondo texturizado global (surface-primary +
    // paper-grain de la f1) ya aporta el fill $surface-primary del .pen.
    <nav
      aria-label={t('main')}
      className='relative flex w-full items-center justify-between px-16 py-5'
    >
      <TransitionLink href='/' className='flex items-center gap-2.5'>
        <span className='relative flex h-8 w-8 items-center justify-center'>
          <CrayonCircle />
          <Feather aria-hidden='true' className='relative h-4 w-4 text-text-inverse' />
        </span>
        <span className='font-heading text-2xl font-bold text-text-primary'>gusblog</span>
      </TransitionLink>

      <div className='flex items-center gap-8'>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} href={item.href} active={isActive(activePath, item)}>
            {t(item.labelKey)}
          </NavLink>
        ))}
      </div>

      <div className='flex items-center gap-4'>
        <SearchPill />
        <LanguageSwitcher />
        <ThemeToggle />
        {user === null
          ? (
            <>
              <Button variant='secondary' href='/signin'>{t('signIn')}</Button>
              <Button href='/signup'>{t('getStarted')}</Button>
            </>
            )
          : (
            <>
              <Button href='/write'>{t('write')}</Button>
              <UserMenu name={user.name} avatarUrl={user.avatarUrl} />
            </>
            )}
      </div>

      <WavyRule />
    </nav>
  )
}
