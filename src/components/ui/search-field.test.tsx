import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { SearchField } from './search-field'

describe('SearchField', () => {
  it('es un form GET a /search con el input llamado q y label accesible', () => {
    render(<SearchField />)
    const form = screen.getByRole('search')
    expect(form).toHaveAttribute('action', '/search')
    expect(form).toHaveAttribute('method', 'get')

    const input = screen.getByRole('textbox', {
      name: 'Search stories, authors and topics',
    })
    expect(input).toHaveAttribute('name', 'q')
  })

  it('precarga la query actual en el input', () => {
    render(<SearchField initialQuery='lighthouse' />)
    expect(
      screen.getByRole('textbox', { name: 'Search stories, authors and topics' })
    ).toHaveValue('lighthouse')
  })

  it('el botón clear vacía el input y le devuelve el foco', async () => {
    const user = userEvent.setup()
    render(<SearchField initialQuery='mapas' />)

    await user.click(screen.getByRole('button', { name: 'Clear search' }))

    const input = screen.getByRole('textbox', {
      name: 'Search stories, authors and topics',
    })
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
  })

  it('sin texto no hay botón clear (nada decorativo sin efecto)', () => {
    render(<SearchField />)
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull()
  })

  it('el contenedor lleva crayon-field para el anillo de foco limpio (f35)', () => {
    render(<SearchField />)
    expect(screen.getByRole('search')).toHaveClass('crayon-field')
  })
})
