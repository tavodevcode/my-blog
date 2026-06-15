'use client'

import { Feather, Menu, Search, UserRound } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { UserMenu } from '@/components/layout/user-menu'
import { CrayonCircle } from '@/components/ui/crayon-circle'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { TransitionLink } from '@/components/ui/transition-link'
import { WavyRule } from '@/components/ui/wavy-rule'
import type { TopNavUser } from '@/components/layout/top-nav'

// Mobile Nav fiel a PvN67 (frame Mobile Components GjCKZ): padding [12,16],
// menú 22 a la izquierda, logo (círculo crayon 26 + gusblog Playfair 19)
// centrado, search 20 + avatar 30 a la derecha, regla wavy inferior. Solo
// <768px (md:hidden); el TopNav desktop queda intacto en ≥768px. El icono
// menú del diseño es estático: aquí abre un menú accesible con los links de
// navegación del TopNav (extensión mínima, mismo precedente que el UserMenu
// de la f8 — sin él, mobile no tendría acceso a Stories/Topics/Authors/About).

interface MenuItem {
  label: string
  href: string
  /** Prefijo de detalle que también activa el item (paridad con TopNav). */
  sectionPrefix?: string
}

const MENU_ITEMS: readonly MenuItem[] = [
  { label: 'Stories', href: '/' },
  { label: 'Topics', href: '/topics', sectionPrefix: '/topic/' },
  { label: 'Authors', href: '/authors', sectionPrefix: '/author/' },
  { label: 'About', href: '/about' },
]

function isActive (pathname: string, item: MenuItem) {
  if (pathname === item.href) return true
  return item.sectionPrefix !== undefined && pathname.startsWith(item.sectionPrefix)
}

export interface MobileNavProps {
  /** Usuario de la sesión (mismo shape que TopNav; lo lee el layout (main)). */
  user?: TopNavUser | null
}

export function MobileNav ({ user = null }: MobileNavProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown (event: PointerEvent) {
      const container = menuRef.current
      if (container !== null && event.target instanceof Node && !container.contains(event.target)) {
        setOpen(false)
      }
    }
    function onKeyDown (event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // El frame Mobile/Article (k2AKJQ) no lleva Mobile Nav: el lector usa la
  // M Article Bar propia de la pantalla (back + acciones).
  if (pathname.startsWith('/post/')) return null

  // Los frames Mobile/Search (qadJm) y Search Empty (Tyr47) tampoco lo
  // llevan: la cabecera es el propio campo de búsqueda y la navegación
  // inferior la cubre el TabBar (search activo).
  if (pathname === '/search') return null

  return (
    <nav
      aria-label='Mobile'
      className='relative flex w-full items-center justify-between px-4 py-3 md:hidden'
    >
      <div ref={menuRef} className='relative'>
        <button
          type='button'
          aria-label='Open menu'
          aria-haspopup='menu'
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className='flex text-text-primary'
        >
          <Menu aria-hidden='true' className='h-[22px] w-[22px]' />
        </button>
        {open && (
          <div
            role='menu'
            aria-label='Sections'
            className='absolute left-0 top-[calc(100%+8px)] z-20 min-w-40 rounded-xl border border-border-subtle bg-surface-card p-1.5 shadow-crayon'
          >
            {MENU_ITEMS.map((item) => (
              <TransitionLink
                key={item.href}
                href={item.href}
                role='menuitem'
                aria-current={isActive(pathname, item) ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={`block w-full rounded-lg px-3 py-2 text-left font-body text-sm hover:bg-surface-primary ${
                  isActive(pathname, item) ? 'font-semibold text-text-primary' : 'text-text-primary'
                }`}
              >
                {item.label}
              </TransitionLink>
            ))}
            {user === null && (
              <>
                <div aria-hidden='true' className='mx-3 my-1 h-px bg-border-subtle' />
                <TransitionLink
                  href='/signin'
                  role='menuitem'
                  onClick={() => setOpen(false)}
                  className='block w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
                >
                  Sign in
                </TransitionLink>
                <TransitionLink
                  href='/signup'
                  role='menuitem'
                  onClick={() => setOpen(false)}
                  className='block w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
                >
                  Get started
                </TransitionLink>
              </>
            )}
          </div>
        )}
      </div>

      {/* Logo centrado real (absolute) para que el desequilibrio izquierda/
          derecha no lo desplace, como en el frame. */}
      <TransitionLink
        href='/'
        className='absolute left-1/2 flex -translate-x-1/2 items-center gap-2'
      >
        <span className='relative flex h-[26px] w-[26px] items-center justify-center'>
          <CrayonCircle />
          <Feather aria-hidden='true' className='relative h-[13px] w-[13px] text-text-inverse' />
        </span>
        <span className='font-heading text-[19px] font-bold text-text-primary'>gusblog</span>
      </TransitionLink>

      <div className='flex items-center gap-3.5'>
        <ThemeToggle />
        <TransitionLink href='/search' aria-label='Search stories' className='flex text-text-secondary'>
          <Search aria-hidden='true' className='h-5 w-5' />
        </TransitionLink>
        {user === null
          ? (
            <TransitionLink href='/signin' aria-label='Sign in' className='flex text-text-secondary'>
              <UserRound aria-hidden='true' className='h-[22px] w-[22px]' />
            </TransitionLink>
            )
          : <UserMenu name={user.name} avatarUrl={user.avatarUrl} size={30} />}
      </div>

      <WavyRule />
    </nav>
  )
}
