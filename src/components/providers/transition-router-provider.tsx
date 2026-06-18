'use client'

import { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'

// i18n (feature 56): el provider usa el usePathname/useRouter LOCALE-AWARE de
// next-intl. Matices que NO deben regresar:
//  - usePathname de next-intl devuelve el path SIN prefijo de locale; cambia
//    igual entre rutas lógicas distintas (`/`→`/about`), así que el efecto que
//    cierra la VT, enfoca el <h1> (f28) y resetea el scroll (f54) sigue
//    disparándose. Es la dependencia del useEffect.
//  - Para la detección de navegación same-page (f51: tabs ?feed=/?tab=, anclas)
//    comparamos contra `window.location.pathname` (CON prefijo) en AMBOS lados,
//    porque `resolveTargetPathname(href)` también lo trae (resuelve con
//    window.location.href). Mezclar uno con prefijo y otro sin él rompería la
//    comparación. Ver `currentBrowserPathname()`.
//  - router.push/replace de next-intl prefijan el locale actual: navigate(href)
//    sigue recibiendo hrefs sin prefijo desde los call-sites.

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

// Resultado de un intento de foco. Distingue "ya está donde debe" (resuelto, el
// caller deja de perseguir) de "enfoqué algo intermedio pero aún no es el target
// final" (el caller sigue esperando el <h1> real).
type FocusOutcome = 'resolved' | 'pending' | 'no-target'

// Enfoca el mejor target disponible bajo `#main` tras una navegación cliente y
// reporta si el foco YA quedó en el destino definitivo. Mejora a11y de
// teclado/lector: el foco no se queda en el link que ya no existe. `preventScroll`
// evita pelear con la restauración de scroll del router. No depende del motion:
// el foco es accesibilidad, no animación (corre también con reduced-motion).
//
// Preferencia de target:
//   - `#main h1`  → destino definitivo (la página final).
//   - `#main` sin h1 y SIN aria-busy → página final legítima sin h1 (fallback ok).
//   - `#main` con aria-busy="true" → estado de carga (loading.tsx): enfocamos el
//     <main> para no perder el foco, pero devolvemos 'pending' para que el caller
//     siga esperando a que el contenido real (con su <h1>) reemplace al skeleton.
//
// Devolver 'pending' al enfocar el <main> del loading es la pieza que faltaba: el
// flaky venía de dar por bueno ese foco intermedio y dejar de perseguir, así que
// el <h1> real nunca lo recibía cuando el Suspense resolvía tras nuestra ventana.
function focusNewPageHeading (): FocusOutcome {
  if (typeof document === 'undefined') return 'no-target'
  const main = document.getElementById('main')
  if (!(main instanceof HTMLElement)) return 'no-target'

  const h1 = main.querySelector('h1')
  const target = h1 ?? main

  // Un <h1> no es focusable por defecto: le damos tabindex=-1 (foco programático,
  // fuera del orden de tabulación) si aún no lo tiene. El <main> ya lo trae.
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1')
  }
  // Evita robar el foco en cada mutación si ya está en su sitio (no replantar el
  // caret ni disparar focus handlers de más durante el reemplazo del Suspense).
  if (document.activeElement !== target) {
    target.focus({ preventScroll: true })
  }

  if (document.activeElement !== target) return 'no-target'
  // Si seguimos en el <main> del estado de carga, el destino aún no llegó.
  if (h1 === null && main.getAttribute('aria-busy') === 'true') return 'pending'
  return 'resolved'
}

// Tope de seguridad para no perseguir el foco indefinidamente si el destino
// nunca llega (query colgada, página sin h1 que nunca sale de aria-busy…). Holgado
// frente al peor caso de resolución del Suspense en local + animación de la VT.
const FOCUS_DEADLINE_MS = 4000

// Persigue el foco del heading destino hasta que el <h1> real exista y quede
// REALMENTE enfocado, sobreviviendo a dos asincronías encadenadas:
//   1) El intercambio del DOM de la View Transition (enfocar antes deja el foco
//      en un nodo que será removido → cae al contenedor raíz: el síntoma).
//   2) El reemplazo del fallback de Suspense (loading.tsx, <main> SIN <h1>) por
//      el contenido real cuando el server component async resuelve.
//
// Estrategia: si hay VT, esperamos a `transition.ready` (DOM nuevo ya
// intercambiado) para el primer intento; luego un MutationObserver sobre el
// <body> reintenta el foco en cada mutación hasta que `focusNewPageHeading`
// devuelve 'resolved'. El observer cubre la resolución del Suspense sin importar
// cuánto tarde (no adivinamos frames), con un deadline duro como red de
// seguridad. Devuelve un cancelador para que el efecto lo limpie si el pathname
// cambia otra vez antes de tiempo.
function scheduleFocusNewPageHeading (whenReady?: Promise<unknown>): () => void {
  if (typeof document === 'undefined') {
    return () => {}
  }

  let cancelled = false
  let observer: MutationObserver | null = null
  let deadlineTimer: ReturnType<typeof setTimeout> | null = null

  const stop = (): void => {
    observer?.disconnect()
    observer = null
    if (deadlineTimer !== null) {
      clearTimeout(deadlineTimer)
      deadlineTimer = null
    }
  }

  // Devuelve true si ya no hay nada más que perseguir (resuelto o sin target).
  const attempt = (): boolean => focusNewPageHeading() === 'resolved'

  const start = (): void => {
    if (cancelled) return
    if (attempt()) return

    // Aún no llegó el <h1> definitivo: observamos el DOM y reintentamos en cada
    // cambio (el reemplazo del fallback de Suspense dispara mutaciones aquí).
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (cancelled) return
        if (attempt()) stop()
      })
      observer.observe(document.body, { childList: true, subtree: true })
    }

    deadlineTimer = setTimeout(() => {
      // Último intento al expirar el plazo: deja el foco en lo mejor disponible
      // (p. ej. el <main>) en vez de no enfocar nada.
      focusNewPageHeading()
      stop()
    }, FOCUS_DEADLINE_MS)
  }

  if (whenReady !== undefined) {
    // `ready` rechaza si la VT se salta/aborta; el DOM se intercambia igual, así
    // que arrancamos el foco en ambos casos.
    whenReady.then(start, start)
  } else {
    start()
  }

  return () => {
    cancelled = true
    stop()
  }
}

// Resuelve el pathname destino de un href (relativo, absoluto o hash-only)
// ignorando query y hash. `navigate` corre en cliente, pero protegemos
// `window` por seguridad SSR; sin él no podemos comparar, así que devolvemos
// `null` para no bloquear la navegación.
function resolveTargetPathname (href: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return new URL(href, window.location.href).pathname
  } catch {
    return null
  }
}

// Pathname REAL del navegador (CON prefijo de locale, p. ej. `/es/dashboard`).
// La comparación same-page debe ser homogénea con `resolveTargetPathname` (que
// también resuelve con prefijo desde window.location.href); usar el usePathname
// de next-intl aquí (sin prefijo) rompería la detección de tabs/anclas (f51).
function currentBrowserPathname (): string | null {
  if (typeof window === 'undefined') return null
  return window.location.pathname
}

// True si el href destino apunta a un ancla (`#…`) DENTRO de otra ruta
// (cross-pathname con hash, p. ej. `/post/x#seccion`). En ese caso el scroll lo
// manda el ancla del navegador, así que no forzamos el reset al tope. Los hrefs
// hash-only (same-page) ni llegan aquí: `navigate` sale antes por la rama
// same-pathname.
function hasHash (href: string): boolean {
  if (typeof window === 'undefined') return href.includes('#')
  try {
    return new URL(href, window.location.href).hash !== ''
  } catch {
    return href.includes('#')
  }
}

// Reset de scroll al tope tras una navegación cross-pathname. Lo hacemos NOSOTROS
// (en vez de depender del scroll-to-top implícito de Next) porque la View
// Transition puentea ese reset: el `router.push` corre dentro de
// `startViewTransition`, y el orden entre el intercambio de DOM de la VT y el
// scroll de Next no está garantizado → la ruta nueva conservaba "a veces" el
// scrollY anterior y tapaba el nav. Anclado a `transition.ready` (o síncrono sin
// VT), cae en el frame correcto y es determinista.
function resetScrollToTop (): void {
  if (typeof window !== 'undefined') {
    window.scrollTo(0, 0)
  }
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

  // Backstop: timer que resuelve la promesa de la VT si el pathname no cambia
  // en un margen corto (navegación same-page imprevista). Lo limpiamos cuando
  // el efecto de pathname llega primero (navegación normal entre rutas).
  const backstopRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Red de seguridad i18n (feature 56): con el router locale-aware de next-intl
  // hay navegaciones donde el commit que cambia el `usePathname` (sin prefijo)
  // tarda más que el tick del backstop bajo carga (p. ej. redirecciones de auth
  // encadenadas). Si NI el efecto de pathname NI el backstop cierran la VT, el
  // navegador la aborta a los ~4s con `TimeoutError: Transition was aborted`
  // (unhandledRejection que en dev dispara el overlay de error). Este timer la
  // resuelve ANTES de ese límite, sin alterar el caso normal (el efecto cierra
  // mucho antes). Se limpia en el efecto de pathname junto al backstop.
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // VT en curso de la última navegación. El efecto de pathname la consume para
  // esperar a `ready` (DOM nuevo intercambiado) antes de enfocar, evitando que
  // el foco caiga en un nodo que la transición está por reemplazar.
  const transitionRef = useRef<ViewTransition | null>(null)

  // Si la navegación cross-pathname en curso debe SALTARSE el reset de scroll al
  // tope: cuando el caller pidió `scroll: false` (preserva posición, futuro-proof
  // de las tabs f51 si alguna fuese cross-pathname) o cuando el href lleva un
  // ancla (`#…`) y el scroll lo manda ese ancla. `navigate` lo setea; el efecto
  // de pathname lo consume. Default `false` ⇒ resetear.
  const skipScrollResetRef = useRef(false)

  useEffect(() => {
    // El pathname cambió ⇒ React ya pintó la nueva ruta: cerramos la VT.
    resolveRef.current?.()
    resolveRef.current = null
    if (backstopRef.current !== null) {
      clearTimeout(backstopRef.current)
      backstopRef.current = null
    }
    if (safetyRef.current !== null) {
      clearTimeout(safetyRef.current)
      safetyRef.current = null
    }

    if (!didMountRef.current) {
      didMountRef.current = true
      return
    }

    // Esperamos a `transition.ready` (el navegador ya intercambió el DOM nuevo y
    // la animación va a empezar) antes de enfocar, y reintentamos por frames como
    // defensa en profundidad hasta que el <main>/<h1> del destino quede REALMENTE
    // enfocado. Esto elimina la carrera del rAF único, que enfocaba antes del
    // intercambio y dejaba el foco en el contenedor raíz (el síntoma del flaky).
    const transition = transitionRef.current
    transitionRef.current = null

    // Reset de scroll al tope SOLO en cross-pathname (este efecto solo corre al
    // cambiar `pathname`: las tabs same-pathname de f51 salen antes en `navigate`
    // y nunca llegan aquí). Anclado al mismo `ready` que el foco para caer tras el
    // intercambio de DOM de la VT; sin VT (`ready` undefined) lo hacemos síncrono
    // (fallback Safari/Firefox). Se salta si el caller pidió `scroll: false` o si
    // el destino lleva ancla. El `scrollTo` y el `focus({ preventScroll })` no
    // compiten: el scroll lo fijamos nosotros, el foco no lo mueve.
    const skipScrollReset = skipScrollResetRef.current
    skipScrollResetRef.current = false
    if (!skipScrollReset) {
      if (transition?.ready !== undefined) {
        transition.ready.then(resetScrollToTop, resetScrollToTop)
      } else {
        resetScrollToTop()
      }
    }

    return scheduleFocusNewPageHeading(transition?.ready)
  }, [pathname])

  // Si el documento se oculta o la transición se aborta, soltamos la promesa
  // pendiente para no dejar la página congelada.
  useEffect(() => {
    return () => {
      resolveRef.current?.()
      resolveRef.current = null
      if (backstopRef.current !== null) {
        clearTimeout(backstopRef.current)
        backstopRef.current = null
      }
      if (safetyRef.current !== null) {
        clearTimeout(safetyRef.current)
        safetyRef.current = null
      }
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

      // Navegación same-page (cambio de hash o de query sin cambiar de ruta):
      // el commit de pathname no llega, así que abrir una VT la dejaría colgada
      // hasta el TimeoutError. Hacemos el push directo sin transición. NO tocamos
      // `skipScrollResetRef`: el efecto de pathname no se dispara aquí, así que el
      // scroll se conserva (las tabs f51 con `scroll: false` viven en esta rama).
      // Comparamos contra el pathname REAL del navegador (con prefijo de locale),
      // homogéneo con `resolveTargetPathname` — el usePathname de next-intl iría
      // sin prefijo y la igualdad nunca casaría (f51 regresaría).
      const targetPathname = resolveTargetPathname(href)
      const browserPathname = currentBrowserPathname()
      if (targetPathname !== null && targetPathname === browserPathname) {
        push()
        return
      }

      // Cross-pathname: el efecto de pathname reseteará el scroll al tope salvo
      // que el caller pida explícitamente `scroll: false` o el destino lleve un
      // ancla (`#…`), en cuyo caso el scroll lo manda el ancla.
      skipScrollResetRef.current = scroll === false || hasHash(href)

      if (!supportsViewTransitions() || prefersReducedMotion()) {
        push()
        return
      }

      // Una VT pendiente: la resolvemos antes de abrir otra para no encadenar
      // promesas colgadas.
      resolveRef.current?.()
      resolveRef.current = null
      if (backstopRef.current !== null) {
        clearTimeout(backstopRef.current)
        backstopRef.current = null
      }

      const transition = document.startViewTransition(
        () =>
          new Promise<void>(resolve => {
            resolveRef.current = resolve
          })
      )
      // El efecto de pathname la consume para esperar a `ready` antes de enfocar.
      transitionRef.current = transition

      // Si el navegador aborta la transición (skipTransition, error), liberamos
      // la promesa por si el efecto de pathname no llega a dispararse.
      transition.finished.catch(() => {
        resolveRef.current?.()
        resolveRef.current = null
      })

      // `updateCallbackDone` es la promesa del callback (la que resolvemos vía
      // resolveRef). Si por un caso degenerado expira (~4s) sin resolverse,
      // rechaza con `TimeoutError: Transition was aborted` y, sin este catch,
      // se propaga como unhandledRejection (en dev dispara el overlay de error y
      // ensucia los tests). La ignoramos: el cambio de DOM ya ocurrió igual.
      transition.updateCallbackDone.catch(() => {})

      // Backstop defensivo: si el pathname no cambia en el próximo tick (una
      // navegación same-page que no detectamos arriba), el efecto de pathname no
      // se dispara y la promesa colgaría 4s. La resolvemos nosotros, igual que
      // hace el efecto, solo si sigue pendiente. La navegación normal entre
      // rutas limpia este timer desde el efecto de pathname antes de que corra.
      backstopRef.current = setTimeout(() => {
        backstopRef.current = null
        resolveRef.current?.()
        resolveRef.current = null
      }, 0)

      // Red de seguridad i18n: cubre el caso en que el backstop de tick-0 se
      // limpie (porque el efecto de pathname corrió) pero la promesa de la VT
      // siga pendiente por un commit lento del router de next-intl bajo carga.
      // Resuelve antes del límite de ~4s del navegador para no inyectar el
      // TimeoutError. El efecto de pathname lo limpia en la navegación normal.
      safetyRef.current = setTimeout(() => {
        safetyRef.current = null
        resolveRef.current?.()
        resolveRef.current = null
      }, 1500)

      push()
    },
    // `navigate` ya no lee el `pathname` de next-intl (la comparación same-page
    // usa window.location.pathname); solo depende del router locale-aware, que se
    // re-memoiza al cambiar de ruta/locale.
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
