import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RootError from './error'

describe('error boundary raíz', () => {
  beforeEach(() => {
    // El boundary loguea el error (observabilidad): silenciado en tests.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra la card de error estilizada con título Playfair y texto de ayuda', () => {
    render(<RootError error={new Error('boom')} reset={() => {}} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Something went sideways' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/An unexpected error interrupted the story/)).toBeInTheDocument()
  })

  it('Try again invoca el reset del boundary', async () => {
    const reset = vi.fn()
    render(<RootError error={new Error('boom')} reset={reset} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('ofrece la salida Back home hacia /', () => {
    render(<RootError error={new Error('boom')} reset={() => {}} />)
    expect(screen.getByRole('link', { name: 'Back home' })).toHaveAttribute('href', '/')
  })

  it('nunca enseña el mensaje del error real al lector', () => {
    render(<RootError error={new Error('secreto interno')} reset={() => {}} />)
    expect(screen.queryByText(/secreto interno/)).toBeNull()
  })
})
