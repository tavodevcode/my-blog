'use client'

import { Feather, Search } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'
import { NavLink } from '@/components/ui/nav-link'

// Fiel al componente Top Nav `wcsxw` del .pen: padding 20/64, space-between,
// logo (Crayon Circle dsK0V + quill + gusblog), links con squiggle activo,
// Search Pill h7Y7mK y Nav Wavy Rule gtefR. Estructura exacta en
// progress/explore_top_nav_footer_layout.md.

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
  label: string
  href: string
  /** Prefijo de detalle que también activa el link (p. ej. /topic/[slug]). */
  sectionPrefix?: string
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Stories', href: '/' },
  { label: 'Topics', href: '/topics', sectionPrefix: '/topic/' },
  { label: 'Authors', href: '/authors', sectionPrefix: '/author/' },
  { label: 'About', href: '/about' },
]

function isActive (pathname: string, item: NavItem) {
  if (pathname === item.href) return true
  return item.sectionPrefix !== undefined && pathname.startsWith(item.sectionPrefix)
}

// Crayon Circle del Logo Mark (path 32×32 del .pen, fill accent-primary +
// stroke crayon 1.5).
function CrayonCircle () {
  return (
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
  )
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

// Nav Wavy Rule gtefR: separador pegado al borde inferior del nav,
// estirado al 100% del ancho.
function WavyRule () {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 1440 3'
      preserveAspectRatio='none'
      className='pointer-events-none absolute inset-x-0 bottom-0 h-[3px] w-full text-border-subtle'
      fill='none'
    >
      <path
        d='M0 1.5c240-1 480 1 720 0 240-1 480 1 720 0'
        stroke='currentColor'
        strokeWidth={1.2}
        strokeLinecap='round'
      />
    </svg>
  )
}

// Search Pill h7Y7mK (170×38): en la f3 es un enlace a /search; la búsqueda
// real llega en la feature 14.
function SearchPill () {
  return (
    <Link
      href='/search'
      className='relative flex h-[38px] w-[170px] items-center gap-2 rounded-full bg-surface-card px-4'
    >
      <CrayonSearchOutline />
      <Search aria-hidden='true' className='h-[15px] w-[15px] text-text-muted' />
      <span className='font-caption text-[13px] text-text-muted'>Search stories…</span>
    </Link>
  )
}

export function TopNav ({ user = null, currentPath }: TopNavProps) {
  const pathname = usePathname()
  const activePath = currentPath ?? pathname

  return (
    // Sin bg propio: el fondo texturizado global (surface-primary +
    // paper-grain de la f1) ya aporta el fill $surface-primary del .pen.
    <nav
      aria-label='Main'
      className='relative flex w-full items-center justify-between px-16 py-5'
    >
      <Link href='/' className='flex items-center gap-2.5'>
        <span className='relative flex h-8 w-8 items-center justify-center'>
          <CrayonCircle />
          <Feather aria-hidden='true' className='relative h-4 w-4 text-text-inverse' />
        </span>
        <span className='font-heading text-2xl font-bold text-text-primary'>gusblog</span>
      </Link>

      <div className='flex items-center gap-8'>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} href={item.href} active={isActive(activePath, item)}>
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className='flex items-center gap-4'>
        <SearchPill />
        {user === null
          ? (
            <>
              <Button variant='secondary' href='/signin'>Sign in</Button>
              <Button href='/signup'>Get started</Button>
            </>
            )
          : (
            <>
              <Button href='/write'>Write</Button>
              <UserMenu name={user.name} avatarUrl={user.avatarUrl} />
            </>
            )}
      </div>

      <WavyRule />
    </nav>
  )
}
