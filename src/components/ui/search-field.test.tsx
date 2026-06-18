import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderWithIntl } from '@/test/render-intl'
import { SearchField } from './search-field'

const FIELD_LABEL = 'Buscar historias, autores y temas'
const CLEAR_LABEL = 'Limpiar búsqueda'

describe('SearchField', () => {
  it('es un form GET a /search con el input llamado q y label accesible', () => {
    renderWithIntl(<SearchField />)
    const form = screen.getByRole('search')
    expect(form).toHaveAttribute('action', '/search')
    expect(form).toHaveAttribute('method', 'get')

    const input = screen.getByRole('textbox', { name: FIELD_LABEL })
    expect(input).toHaveAttribute('name', 'q')
  })

  it('precarga la query actual en el input', () => {
    renderWithIntl(<SearchField initialQuery='lighthouse' />)
    expect(screen.getByRole('textbox', { name: FIELD_LABEL })).toHaveValue('lighthouse')
  })

  it('el botón clear vacía el input y le devuelve el foco', async () => {
    const user = userEvent.setup()
    renderWithIntl(<SearchField initialQuery='mapas' />)

    await user.click(screen.getByRole('button', { name: CLEAR_LABEL }))

    const input = screen.getByRole('textbox', { name: FIELD_LABEL })
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
  })

  it('sin texto no hay botón clear (nada decorativo sin efecto)', () => {
    renderWithIntl(<SearchField />)
    expect(screen.queryByRole('button', { name: CLEAR_LABEL })).toBeNull()
  })

  it('el contenedor lleva crayon-field para el anillo de foco limpio (f35)', () => {
    renderWithIntl(<SearchField />)
    expect(screen.getByRole('search')).toHaveClass('crayon-field')
  })
})
