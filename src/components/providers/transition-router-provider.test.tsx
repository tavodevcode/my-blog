import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TransitionRouterProvider,
  useTransitionRouter,
} from './transition-router-provider'

const push = vi.fn()
const replace = vi.fn()
let pathname = '/'

vi.mock('next/navigation', () => ({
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

beforeEach(() => {
  push.mockClear()
  replace.mockClear()
  pathname = '/'
  setReducedMotion(false)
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

  it('al cambiar de ruta mueve el foco al <h1> del destino', async () => {
    vi.useFakeTimers()
    const rafSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        const ts = 0
        cb(ts)
        return 0
      })

    try {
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
    } finally {
      rafSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it('si el destino no tiene <h1>, enfoca el <main>', () => {
    const rafSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        const ts = 0
        cb(ts)
        return 0
      })

    try {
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
    } finally {
      rafSpy.mockRestore()
    }
  })
})
