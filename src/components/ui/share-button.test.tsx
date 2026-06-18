import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { ShareButton } from './share-button'

// window.location.origin en jsdom es http://localhost:3000.
const POST = { slug: 'el-rio-recuerda', title: 'El río recuerda' }
const EXPECTED_URL = 'http://localhost:3000/post/el-rio-recuerda'

// jsdom no trae navigator.share ni un navigator.clipboard escribible: definimos
// solo esas propiedades (configurable) sin reemplazar el navigator entero, para
// no romper la referencia interna de userEvent. Se restauran tras cada test.
function defineNavigatorProp (key: 'share' | 'clipboard', value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true, writable: true })
}
function deleteNavigatorProp (key: 'share' | 'clipboard') {
  if (key in navigator) {
    // Borramos la prop redefinida para volver al navigator base de jsdom.
    delete (navigator as unknown as Record<string, unknown>)[key]
  }
}

describe('ShareButton', () => {
  let shareMock: ReturnType<typeof vi.fn>
  let writeTextMock: ReturnType<typeof vi.fn>

  // userEvent.setup() instala su propio stub de navigator.clipboard, así que el
  // mock de clipboard se define SIEMPRE después del setup (no en un beforeEach).
  function setupUser () {
    const user = userEvent.setup()
    defineNavigatorProp('clipboard', { writeText: writeTextMock })
    return user
  }
  beforeEach(() => {
    shareMock = vi.fn().mockResolvedValue(undefined)
    writeTextMock = vi.fn().mockResolvedValue(undefined)
  })

  afterEach(() => {
    deleteNavigatorProp('share')
    deleteNavigatorProp('clipboard')
  })

  it('expone un trigger con nombre accesible honesto e icono 20px', () => {
    const { container } = renderWithIntl(<ShareButton {...POST} />)
    const button = screen.getByRole('button', { name: 'Compartir esta historia' })
    expect(button).toHaveClass('text-text-secondary')
    expect(container.querySelector('svg')).toHaveClass('h-5', 'w-5')
  })

  it('acepta un label accesible contextual', () => {
    renderWithIntl(<ShareButton {...POST} label='Share El río recuerda' />)
    expect(screen.getByRole('button', { name: 'Share El río recuerda' })).toBeInTheDocument()
  })

  describe('con Web Share API disponible', () => {
    it('al hacer click invoca navigator.share con el título y la URL canónica', async () => {
      const user = setupUser()
      defineNavigatorProp('share', shareMock)
      renderWithIntl(<ShareButton {...POST} />)

      await user.click(screen.getByRole('button', { name: 'Compartir esta historia' }))

      expect(shareMock).toHaveBeenCalledWith({ title: POST.title, url: EXPECTED_URL })
      // Con la hoja nativa no hay copia al portapapeles ni confirmación.
      expect(writeTextMock).not.toHaveBeenCalled()
      expect(screen.getByRole('status')).toHaveTextContent('')
    })

    it('si el usuario cancela (AbortError) no cae al fallback ni rompe', async () => {
      shareMock.mockRejectedValueOnce(new DOMException('cancelled', 'AbortError'))
      const user = setupUser()
      defineNavigatorProp('share', shareMock)
      renderWithIntl(<ShareButton {...POST} />)

      await user.click(screen.getByRole('button'))

      expect(writeTextMock).not.toHaveBeenCalled()
      expect(screen.getByRole('status')).toHaveTextContent('')
    })

    it('si navigator.share falla por otro motivo cae al fallback de copiar', async () => {
      shareMock.mockRejectedValueOnce(new Error('share failed'))
      const user = setupUser()
      defineNavigatorProp('share', shareMock)
      renderWithIntl(<ShareButton {...POST} />)

      await user.click(screen.getByRole('button'))

      expect(writeTextMock).toHaveBeenCalledWith(EXPECTED_URL)
      expect(await screen.findByText('Enlace copiado')).toBeInTheDocument()
    })
  })

  describe('sin Web Share API (fallback a portapapeles)', () => {
    it('copia la URL canónica al portapapeles y muestra la confirmación accesible', async () => {
      const user = setupUser() // sin navigator.share definido
      renderWithIntl(<ShareButton {...POST} />)

      // El contenedor del status existe siempre (aria-live polite) y arranca vacío.
      const status = screen.getByRole('status')
      expect(status).toHaveAttribute('aria-live', 'polite')
      expect(status).toHaveTextContent('')

      await user.click(screen.getByRole('button', { name: 'Compartir esta historia' }))

      expect(writeTextMock).toHaveBeenCalledWith(EXPECTED_URL)
      expect(await screen.findByText('Enlace copiado')).toBeInTheDocument()
    })

    it('la confirmación se auto-oculta tras ~2s', async () => {
      // Timers reales: combinar userEvent (click async) con fake timers es
      // frágil; el auto-ocultado son 2s, un waitFor real de hasta 2.5s es
      // determinista y simple.
      const user = setupUser()
      renderWithIntl(<ShareButton {...POST} />)

      await user.click(screen.getByRole('button'))
      expect(screen.getByText('Enlace copiado')).toBeInTheDocument()

      await waitFor(
        () => expect(screen.getByRole('status')).toHaveTextContent(''),
        { timeout: 2500 }
      )
    })
  })
})
