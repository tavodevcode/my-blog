import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import GlobalError from './global-error'

// El global-error provee su propio <html>/<body> + NextIntlClientProvider (es por
// defecto vía localeFromPath en jsdom). RTL renderiza el <html> anidado dentro del
// container (jsdom lo tolera); los queries por rol/texto funcionan igual.
describe('global error boundary raíz', () => {
  beforeEach(() => {
    // El boundary loguea el error (observabilidad): silenciado en tests.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra la card de error estilizada con título Playfair y texto de ayuda', () => {
    render(<GlobalError error={new Error('boom')} reset={() => {}} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Algo se torció' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/Un error inesperado interrumpió la historia/)).toBeInTheDocument()
  })

  it('Reintentar invoca el reset del boundary', async () => {
    const reset = vi.fn()
    render(<GlobalError error={new Error('boom')} reset={reset} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('ofrece la salida Volver al inicio hacia /', () => {
    render(<GlobalError error={new Error('boom')} reset={() => {}} />)
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })

  it('nunca enseña el mensaje del error real al lector', () => {
    render(<GlobalError error={new Error('secreto interno')} reset={() => {}} />)
    expect(screen.queryByText(/secreto interno/)).toBeNull()
  })
})
