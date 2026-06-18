'use client'

import { Moon, Sun } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { normalizeTheme, serializeThemeCookie, THEME_COOKIE, type Theme } from '@/lib/theme/theme'

// Theme toggle fiel al componente ViYCa del .pen (switch tipo píldora, no un
// icono suelto; ver progress/design-refs/pencil-dark-toggle-loading.md):
//   · track 62×30, radius-full, padding 3, fill surface-secondary, stroke
//     border-subtle (en el .pen ambos son el mismo beige light → tokens, adaptan en dark).
//   · knob 24×24 radius-full fill surface-card con sombra SUAVE (--shadow-toggle-knob,
//     blur 3 offset 0,1 — no la crayon dura, f36); contiene el sol
//     (lucide `sun` 14, accent-primary). Knob a la IZQUIERDA = light.
//   · luna (lucide `moon` 13, text-muted @ ~0.55) fija a la derecha del track.
// Al click alterna `data-theme` en <html> y persiste la cookie `theme`. Sin
// libs de estado: el estado vive en la cookie (server) + el atributo (client).

function readThemeFromCookie (): Theme | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`))
  return normalizeTheme(match?.[1])
}

export function ThemeToggle () {
  const t = useTranslations('a11y')
  // SSR-safe: el primer render coincide con el server (no toca document). El
  // estado real se resuelve tras montar leyendo el sistema externo (cookie →
  // matchMedia) y sincronizándolo con React. Es el caso legítimo de
  // "suscribirse a un sistema externo al montar" del propio docs de useEffect;
  // el lint heurístico de set-state-in-effect no lo distingue.
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    const fromCookie = readThemeFromCookie()
    if (fromCookie !== null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync inicial desde la cookie
      setTheme(fromCookie)
      return
    }
    // Sin preferencia explícita: sigue al sistema (el root layout no pintó
    // data-theme y el @media manda; el knob refleja ese estado). matchMedia
    // puede no existir en entornos de test → fallback a light.
    const prefersDark = typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    setTheme(prefersDark ? 'dark' : 'light')
  }, [])

  const isDark = theme === 'dark'

  function toggle () {
    const next: Theme = isDark ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.dataset.theme = next
    document.cookie = serializeThemeCookie(next)
  }

  return (
    <button
      type='button'
      role='switch'
      aria-checked={isDark}
      aria-label={t('toggleTheme')}
      onClick={toggle}
      className='relative flex h-[30px] w-[62px] shrink-0 items-center rounded-full border border-border-subtle bg-surface-secondary p-[3px]'
    >
      {/* Luna fija a la derecha del track (estado dark al fondo). */}
      <Moon
        aria-hidden='true'
        className='pointer-events-none absolute right-[7px] h-[13px] w-[13px] text-text-muted opacity-55'
      />
      {/* Knob deslizante con el sol; en dark se desplaza a la derecha. La sombra
          es la suave del .pen (LWLVD: blur 3, offset 0,1), no la crayon dura. */}
      <span
        className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full bg-surface-card shadow-(--shadow-toggle-knob) transition-transform duration-200 ${
          isDark ? 'translate-x-[32px]' : 'translate-x-0'
        }`}
      >
        <Sun aria-hidden='true' className='h-[14px] w-[14px] text-accent-primary' />
      </span>
    </button>
  )
}
