import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TransitionRouterProvider,
  useTransitionRouter,
} from './transition-router-provider'

const push = vi.fn()
const replace = vi.fn()
let pathname = '/'

// El provider usa el usePathname/useRouter LOCALE-AWARE de @/i18n/navigation
// (feature 56). El `pathname` mock alimenta la dependencia del efecto (path sin
// prefijo). La comparación same-page del provider usa window.location.pathname,
// que reseteamos en beforeEach para que cada test parta de '/'.
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => pathname,
}))

function Consumer ({ href, opts }: { href: string, opts?: { replace?: boolean, scroll?: boolean } }) {
  const router = useTransitionRouter()
  return (
    <button type='button' onClick={() => router?.navigate(href, opts)}>
      go
    </button>
  )
}

function setReducedMotion (matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
}

// VT mock que ejecuta el callback (resuelve la promesa interna del provider) y
// expone `ready` ya resuelta, igual que un Chromium feliz.
function installViewTransition () {
  const startViewTransition = vi.fn((cb: () => Promise<void>) => {
    cb().catch(() => {})
    return { finished: Promise.resolve(), ready: Promise.resolve(), updateCallbackDone: Promise.resolve() }
  })
  ;(document as { startViewTransition?: unknown }).startViewTransition = startViewTransition
  return startViewTransition
}

const scrollTo = vi.fn()

beforeEach(() => {
  push.mockClear()
  replace.mockClear()
  scrollTo.mockClear()
  pathname = '/'
  // Reset del pathname REAL del navegador (lo usa la comparación same-page del
  // provider). Algún test lo cambia con replaceState; partimos siempre de '/'.
  window.history.replaceState({}, '', '/')
  setReducedMotion(false)
  vi.stubGlobal('scrollTo', scrollTo)
})

afterEach(() => {
  vi.unstubAllGlobals()
  delete (document as { startViewTransition?: unknown }).startViewTransition
})

describe('TransitionRouterProvider', () => {
  it('sin startViewTransition, navega directo con router.push', async () => {
    delete (document as { startViewTransition?: unknown }).startViewTransition
    render(
      <TransitionRouterProvider>
        <Consumer href='/topics' />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(push).toHaveBeenCalledWith('/topics', { scroll: undefined })
    expect(document.startViewTransition).toBeUndefined()
  })

  it('con prefers-reduced-motion: reduce, navega directo sin View Transition', async () => {
    setReducedMotion(true)
    const startViewTransition = vi.fn()
    ;(document as { startViewTransition?: unknown }).startViewTransition = startViewTransition
    render(
      <TransitionRouterProvider>
        <Consumer href='/about' />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/about', { scroll: undefined })
  })

  it('con la API disponible, abre startViewTransition y dispara router.push', async () => {
    const startViewTransition = vi.fn((cb: () => Promise<void>) => {
      cb().catch(() => {})
      return { finished: Promise.resolve(), ready: Promise.resolve(), updateCallbackDone: Promise.resolve() }
    })
    ;(document as { startViewTransition?: unknown }).startViewTransition = startViewTransition
    render(
      <TransitionRouterProvider>
        <Consumer href='/authors' />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('/authors', { scroll: undefined })
  })

  it('mismo pathname (hash-only #latest): NO abre View Transition, push directo', async () => {
    pathname = '/'
    const startViewTransition = vi.fn()
    ;(document as { startViewTransition?: unknown }).startViewTransition = startViewTransition
    render(
      <TransitionRouterProvider>
        <Consumer href='#latest' />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('#latest', { scroll: undefined })
  })

  it('mismo pathname con query distinta: NO abre View Transition', async () => {
    pathname = '/search'
    const startViewTransition = vi.fn()
    ;(document as { startViewTransition?: unknown }).startViewTransition = startViewTransition
    window.history.replaceState({}, '', '/search')
    render(
      <TransitionRouterProvider>
        <Consumer href='/search?q=foo' />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/search?q=foo', { scroll: undefined })
  })

  it('pathname distinto: SÍ abre View Transition', async () => {
    pathname = '/'
    const startViewTransition = vi.fn((cb: () => Promise<void>) => {
      cb().catch(() => {})
      return { finished: Promise.resolve(), ready: Promise.resolve(), updateCallbackDone: Promise.resolve() }
    })
    ;(document as { startViewTransition?: unknown }).startViewTransition = startViewTransition
    render(
      <TransitionRouterProvider>
        <Consumer href='/about' />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('/about', { scroll: undefined })
  })

  it('respeta replace y scroll', async () => {
    delete (document as { startViewTransition?: unknown }).startViewTransition
    render(
      <TransitionRouterProvider>
        <Consumer href='/library' opts={{ replace: true, scroll: false }} />
      </TransitionRouterProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(replace).toHaveBeenCalledWith('/library', { scroll: false })
    expect(push).not.toHaveBeenCalled()
  })

  it('useTransitionRouter devuelve null fuera del provider', () => {
    function Probe () {
      const router = useTransitionRouter()
      return <span>{router === null ? 'sin-provider' : 'con-provider'}</span>
    }
    render(<Probe />)
    expect(screen.getByText('sin-provider')).toBeInTheDocument()
  })

  it('no roba el foco en la carga inicial (primer render)', () => {
    render(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1}>
          <h1 tabIndex={-1}>Inicio</h1>
        </main>
      </TransitionRouterProvider>
    )
    expect(document.activeElement).toBe(document.body)
  })

  it('al cambiar de ruta mueve el foco al <h1> del destino', () => {
    // Sin VT en jsdom (no hay startViewTransition): el scheduler intenta el foco
    // de forma síncrona en el commit. El <h1> ya existe → foco inmediato.
    const { rerender } = render(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1}>
          <h1 tabIndex={-1}>Inicio</h1>
        </main>
      </TransitionRouterProvider>
    )

    pathname = '/about'
    rerender(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1}>
          <h1 tabIndex={-1}>About</h1>
        </main>
      </TransitionRouterProvider>
    )

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'About' }))
  })

  it('persigue el <h1> real cuando el destino aún muestra el loading (Suspense)', async () => {
    // Reproduce la causa del flaky: tras navegar, Next pinta primero loading.tsx
    // (<main id="main" aria-busy> SIN <h1>). El provider enfoca ese <main> para
    // no perder el foco, pero NO se da por satisfecho: cuando el contenido real
    // (con su <h1>) reemplaza al skeleton, un MutationObserver mueve el foco al
    // <h1>. La versión anterior se quedaba en el <main> del loading.
    const { rerender } = render(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1}><h1 tabIndex={-1}>Inicio</h1></main>
      </TransitionRouterProvider>
    )

    // Commit 1: fallback de Suspense, <main> aria-busy sin <h1>.
    pathname = '/authors'
    rerender(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1} aria-busy='true' data-testid='loading'>
          <p>Loading authors…</p>
        </main>
      </TransitionRouterProvider>
    )

    // Intermedio: el foco está en el <main> del loading (no se pierde), pero el
    // scheduler sigue esperando el <h1> real (sigue observando el DOM).
    expect(document.activeElement).toBe(screen.getByTestId('loading'))

    // Commit 2: el server component resuelve y entra el contenido con su <h1>.
    rerender(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1}><h1 tabIndex={-1}>Authors</h1></main>
      </TransitionRouterProvider>
    )

    // El MutationObserver reacciona (microtask) y mueve el foco al <h1> real.
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Authors' }))
    })
  })

  it('si el destino no tiene <h1> y no está cargando, enfoca el <main> (fallback)', () => {
    // Página final legítima sin <h1> (no aria-busy): el <main> es el destino y el
    // scheduler se da por resuelto ahí. Distinto del loading (aria-busy).
    const { rerender } = render(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1}><h1 tabIndex={-1}>Inicio</h1></main>
      </TransitionRouterProvider>
    )

    pathname = '/library'
    rerender(
      <TransitionRouterProvider>
        <main id='main' tabIndex={-1} data-testid='m'>Sin título</main>
      </TransitionRouterProvider>
    )

    expect(document.activeElement).toBe(screen.getByTestId('m'))
  })

  // ── f54: reset de scroll al tope en navegación cross-pathname ──────────────
  describe('scroll reset (f54)', () => {
    it('cross-pathname con VT: resetea el scroll al tope tras transition.ready', async () => {
      pathname = '/'
      installViewTransition()
      const { rerender } = render(
        <TransitionRouterProvider>
          <Consumer href='/about' />
        </TransitionRouterProvider>
      )

      // navigate abre la VT (setea los refs); el scroll aún NO se ha tocado: el
      // reset vive en el efecto de pathname, no en navigate.
      await userEvent.click(screen.getByRole('button', { name: 'go' }))
      expect(scrollTo).not.toHaveBeenCalled()

      // Commit de la ruta nueva: el efecto de pathname corre y, tras `ready`
      // (microtask), resetea el scroll al tope (0,0).
      pathname = '/about'
      rerender(
        <TransitionRouterProvider>
          <Consumer href='/about' />
        </TransitionRouterProvider>
      )

      await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0))
    })

    it('cross-pathname sin VT (fallback): resetea el scroll al tope de forma síncrona', async () => {
      pathname = '/'
      delete (document as { startViewTransition?: unknown }).startViewTransition
      const { rerender } = render(
        <TransitionRouterProvider>
          <Consumer href='/authors' />
        </TransitionRouterProvider>
      )

      await userEvent.click(screen.getByRole('button', { name: 'go' }))

      pathname = '/authors'
      rerender(
        <TransitionRouterProvider>
          <Consumer href='/authors' />
        </TransitionRouterProvider>
      )

      // Sin VT (`ready` undefined) el reset es síncrono en el commit.
      expect(scrollTo).toHaveBeenCalledWith(0, 0)
    })

    it('same-pathname (tab ?feed=, f51): NO resetea el scroll', async () => {
      pathname = '/'
      installViewTransition()
      render(
        <TransitionRouterProvider>
          <Consumer href='/?feed=popular' opts={{ scroll: false }} />
        </TransitionRouterProvider>
      )

      // Tab del feed: misma ruta, solo cambia ?feed=. navigate hace push directo
      // y el pathname NO cambia → el efecto de scroll no se dispara. (En la app
      // real `usePathname` no cambia para un cambio de query.)
      await userEvent.click(screen.getByRole('button', { name: 'go' }))
      expect(push).toHaveBeenCalledWith('/?feed=popular', { scroll: false })

      // Aunque forzáramos un re-render con el MISMO pathname, el efecto (dep
      // [pathname]) no vuelve a correr: el scroll se conserva.
      await Promise.resolve()
      expect(scrollTo).not.toHaveBeenCalled()
    })

    it('cross-pathname con scroll:false explícito: NO resetea (preserva posición)', async () => {
      pathname = '/'
      installViewTransition()
      const { rerender } = render(
        <TransitionRouterProvider>
          <Consumer href='/about' opts={{ scroll: false }} />
        </TransitionRouterProvider>
      )

      await userEvent.click(screen.getByRole('button', { name: 'go' }))

      pathname = '/about'
      rerender(
        <TransitionRouterProvider>
          <Consumer href='/about' opts={{ scroll: false }} />
        </TransitionRouterProvider>
      )

      // El caller pidió scroll:false: respetamos su intención también cross-route.
      await Promise.resolve()
      await Promise.resolve()
      expect(scrollTo).not.toHaveBeenCalled()
    })

    it('cross-pathname con ancla (#seccion): NO resetea (manda el ancla)', async () => {
      pathname = '/'
      installViewTransition()
      const { rerender } = render(
        <TransitionRouterProvider>
          <Consumer href='/about#values' />
        </TransitionRouterProvider>
      )

      await userEvent.click(screen.getByRole('button', { name: 'go' }))

      pathname = '/about'
      rerender(
        <TransitionRouterProvider>
          <Consumer href='/about#values' />
        </TransitionRouterProvider>
      )

      // Deep-link con ancla: el scroll lo manda el navegador hacia #values, no
      // forzamos el tope.
      await Promise.resolve()
      await Promise.resolve()
      expect(scrollTo).not.toHaveBeenCalled()
    })

    it('mount inicial (primer render): NO resetea el scroll', () => {
      pathname = '/'
      installViewTransition()
      render(
        <TransitionRouterProvider>
          <main id='main' tabIndex={-1}><h1 tabIndex={-1}>Inicio</h1></main>
        </TransitionRouterProvider>
      )
      // El guard didMountRef corta antes de tocar el scroll en la carga inicial.
      expect(scrollTo).not.toHaveBeenCalled()
    })
  })
})
