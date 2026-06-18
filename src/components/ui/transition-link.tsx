'use client'

import type { ComponentProps, MouseEvent } from 'react'
import { useTransitionRouter } from '@/components/providers/transition-router-provider'
import { Link } from '@/i18n/navigation'

// El <Link> de next-intl (feature 56) reemplaza a next/link POR DEBAJO: acepta
// las mismas props (href, replace, scroll, target, onClick…) y prefija el locale
// activo automáticamente, así los 24 call-sites siguen pasando hrefs SIN prefijo
// (`/dashboard`, `/post/x`). El TransitionLink sigue siendo el único chokepoint de
// View Transitions; next-intl es el chokepoint de locale.
export type TransitionLinkProps = ComponentProps<typeof Link>

function isModifiedEvent (event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  )
}

function hrefToString (href: TransitionLinkProps['href']): string | null {
  if (typeof href === 'string') return href
  // UrlObject: solo interceptamos hrefs internos simples (pathname); los
  // objetos complejos caen a la navegación nativa de <Link>.
  if (href !== null && typeof href === 'object' && typeof href.pathname === 'string') {
    return href.pathname + (typeof href.search === 'string' ? href.search : '')
  }
  return null
}

function isExternal (href: string): boolean {
  return /^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('//')
}

// Un href hash-only (`#latest`) referencia un ancla de la página actual: no
// cambia la ruta, así que interceptarlo abriría una View Transition que nunca
// se cerraría (el efecto de `pathname` del provider no se dispara) y expiraría
// con TimeoutError. Lo dejamos caer al scroll de ancla nativo de <Link>.
function isHashOnly (href: string): boolean {
  return href.startsWith('#')
}

// Drop-in de <Link> que envuelve la navegación soft en una View Transition vía
// el TransitionRouterProvider. Fuera del provider, o ante cualquier caso que el
// navegador deba manejar (modificadores, target externo, href externo), delega
// en el comportamiento nativo de <Link>.
export function TransitionLink ({
  href,
  replace,
  scroll,
  target,
  onClick,
  ...rest
}: TransitionLinkProps) {
  const router = useTransitionRouter()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)

    if (router === null) return
    if (event.defaultPrevented) return
    if (isModifiedEvent(event)) return
    if (target !== undefined && target !== '_self') return

    const url = hrefToString(href)
    if (url === null || isExternal(url) || isHashOnly(url)) return

    event.preventDefault()
    router.navigate(url, { replace, scroll })
  }

  return (
    <Link
      href={href}
      replace={replace}
      scroll={scroll}
      target={target}
      onClick={handleClick}
      {...rest}
    />
  )
}
