'use client'

import { usePathname, useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

export interface NavigateOptions {
  replace?: boolean
  scroll?: boolean
}

export interface TransitionRouter {
  navigate: (href: string, options?: NavigateOptions) => void
}

// Default no-op router: permite que TransitionLink se renderice fuera del
// provider (p. ej. en tests RTL aislados) cayendo a la navegación nativa de
// <Link>. El provider real reemplaza este valor cuando está montado.
const TransitionRouterContext = createContext<TransitionRouter | null>(null)

function supportsViewTransitions (): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function'
  )
}

function prefersReducedMotion (): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// Mueve el foco al <h1> del destino (o al <main> si no hay h1) tras una
// navegación cliente. Mejora a11y de teclado/lector: el foco no se queda en el
// link que ya no existe. `preventScroll` evita pelear con la restauración de
// scroll del router. No depende del motion: el foco es accesibilidad, no
// animación (por eso corre también con prefers-reduced-motion).
function focusNewPageHeading (): void {
  if (typeof document === 'undefined') return
  const main = document.getElementById('main')
  const target = main?.querySelector('h1') ?? main
  if (!(target instanceof HTMLElement)) return

  // Un <h1> no es focusable por defecto: le damos tabindex=-1 (foco
  // programático, no en el orden de tabulación) si aún no lo tiene. El <main>
  // ya lo trae desde el markup.
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1')
  }
  target.focus({ preventScroll: true })
}

export function TransitionRouterProvider ({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()

  // `resolve` finaliza la promesa que mantiene viva la View Transition. Se
  // dispara desde el efecto sobre `pathname` para esperar al commit asíncrono
  // de React 19 (evita la race condition de resolver antes de pintar).
  const resolveRef = useRef<(() => void) | null>(null)

  // Distingue la carga inicial de las navegaciones cliente: NO robamos el foco
  // en el primer render (el usuario podría estar leyendo desde el SSR).
  const didMountRef = useRef(false)

  useEffect(() => {
    // El pathname cambió ⇒ React ya pintó la nueva ruta: cerramos la VT.
    resolveRef.current?.()
    resolveRef.current = null

    if (!didMountRef.current) {
      didMountRef.current = true
      return
    }

    // Esperamos al frame siguiente para que el <main>/<h1> del destino ya esté
    // en el DOM (y que termine la View Transition si la hubo) antes de enfocar.
    const raf = requestAnimationFrame(focusNewPageHeading)
    return () => { cancelAnimationFrame(raf) }
  }, [pathname])

  // Si el documento se oculta o la transición se aborta, soltamos la promesa
  // pendiente para no dejar la página congelada.
  useEffect(() => {
    return () => {
      resolveRef.current?.()
      resolveRef.current = null
    }
  }, [])

  const navigate = useCallback(
    (href: string, options: NavigateOptions = {}) => {
      const { replace = false, scroll } = options
      const push = () => {
        if (replace) {
          router.replace(href, { scroll })
        } else {
          router.push(href, { scroll })
        }
      }

      if (!supportsViewTransitions() || prefersReducedMotion()) {
        push()
        return
      }

      // Una VT pendiente: la resolvemos antes de abrir otra para no encadenar
      // promesas colgadas.
      resolveRef.current?.()
      resolveRef.current = null

      const transition = document.startViewTransition(
        () =>
          new Promise<void>(resolve => {
            resolveRef.current = resolve
          })
      )

      // Si el navegador aborta la transición (skipTransition, error), liberamos
      // la promesa por si el efecto de pathname no llega a dispararse.
      transition.finished.catch(() => {
        resolveRef.current?.()
        resolveRef.current = null
      })

      push()
    },
    [router]
  )

  return (
    <TransitionRouterContext.Provider value={{ navigate }}>
      {children}
    </TransitionRouterContext.Provider>
  )
}

// Devuelve `null` fuera del provider para que el consumidor decida el fallback
// (navegación nativa) sin lanzar.
export function useTransitionRouter (): TransitionRouter | null {
  return useContext(TransitionRouterContext)
}
