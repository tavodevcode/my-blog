import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import LocaleError from './error'

// El error boundary de /[locale] se renderiza DENTRO del [locale]/layout (que ya
// aporta <html>/<body> + provider), así que aquí no monta html propio. Se prueba
// con renderWithIntl por el Button (Link locale-aware) y el copy del frame.
describe('error boundary de [locale]', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra la card de error estilizada con título Playfair y texto de ayuda', () => {
    renderWithIntl(<LocaleError error={new Error('boom')} reset={() => {}} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Algo se torció' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/Un error inesperado interrumpió la historia/)).toBeInTheDocument()
  })

  it('Reintentar invoca el reset del boundary', async () => {
    const reset = vi.fn()
    renderWithIntl(<LocaleError error={new Error('boom')} reset={reset} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('ofrece la salida Volver al inicio hacia /', () => {
    renderWithIntl(<LocaleError error={new Error('boom')} reset={() => {}} />)
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })

  it('nunca enseña el mensaje del error real al lector', () => {
    renderWithIntl(<LocaleError error={new Error('secreto interno')} reset={() => {}} />)
    expect(screen.queryByText(/secreto interno/)).toBeNull()
  })
})
