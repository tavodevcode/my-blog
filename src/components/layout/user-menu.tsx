'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { TransitionLink } from '@/components/ui/transition-link'
import { signOut } from '@/lib/actions/auth'

// Avatar del Top Nav con sesión (componente wcsxw): en reposo es
// visualmente idéntico al diseño (avatar 36 con stroke crayon), pero es un
// botón con un menú accesible que da acceso a las rutas protegidas — Dashboard
// (f18), Your Library (f17), Settings (f19) y "Sign out" que dispara la Server
// Action. Extensión documentada en el explore de la f8: el diseño no trae menú,
// pero el dashboard y la library en desktop solo se alcanzan desde aquí (f37).

export interface UserMenuProps {
  name: string
  avatarUrl: string | null
  /** Diámetro del avatar: 36 en el Top Nav (wcsxw), 30 en el Mobile Nav (PvN67). */
  size?: number
}

export function UserMenu ({ name, avatarUrl, size = 36 }: UserMenuProps) {
  const t = useTranslations('userMenu')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown (event: PointerEvent) {
      const container = containerRef.current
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

  return (
    <div ref={containerRef} className='relative'>
      <button
        type='button'
        aria-label={t('accountMenuFor', { name })}
        aria-haspopup='menu'
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className='flex rounded-full'
      >
        {avatarUrl !== null
          ? <Avatar src={avatarUrl} alt={name} size={size} outlined />
          : (
            // Usuarios nuevos sin avatar (el trigger deja avatar_url null):
            // monograma sobre accent-secondary con el mismo stroke crayon.
            // El diámetro viene por prop (mismo patrón inline que Avatar).
            <span
              aria-hidden='true'
              style={{ width: size, height: size }}
              className='flex items-center justify-center rounded-full border-[1.5px] border-crayon bg-accent-secondary font-heading text-base font-bold text-text-primary'
            >
              {name.charAt(0).toUpperCase()}
            </span>
            )}
      </button>
      {open && (
        <div
          role='menu'
          aria-label={t('account')}
          className='absolute right-0 top-[calc(100%+8px)] z-10 min-w-36 rounded-xl border border-border-subtle bg-surface-card p-1.5 shadow-crayon'
        >
          <TransitionLink
            href='/dashboard'
            role='menuitem'
            onClick={() => setOpen(false)}
            className='block w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
          >
            {t('dashboard')}
          </TransitionLink>
          <TransitionLink
            href='/library'
            role='menuitem'
            onClick={() => setOpen(false)}
            className='block w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
          >
            {t('library')}
          </TransitionLink>
          <TransitionLink
            href='/settings'
            role='menuitem'
            onClick={() => setOpen(false)}
            className='block w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
          >
            {t('settings')}
          </TransitionLink>
          <form action={signOut}>
            <button
              type='submit'
              role='menuitem'
              className='w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
            >
              {t('signOut')}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
