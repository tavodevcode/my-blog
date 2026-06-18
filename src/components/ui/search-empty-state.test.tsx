import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderWithIntl } from '@/test/render-intl'
import { SearchEmptyState } from './search-empty-state'

const SUGGESTIONS = [
  { name: 'Essays', slug: 'essays' },
  { name: 'Memoir', slug: 'memoir' },
  { name: 'Poetry', slug: 'poetry' },
]

describe('SearchEmptyState', () => {
  it('muestra el título del diseño "Buscamos por todas partes" y el texto de ayuda', () => {
    renderWithIntl(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(
      screen.getByRole('heading', { name: 'Buscamos por todas partes' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Todavía no hay historias sobre eso\. Prueba con otras palabras/)
    ).toBeInTheDocument()
  })

  it('PRUEBA enlaza las sugerencias a sus topic pages reales', () => {
    renderWithIntl(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(screen.getByText('PRUEBA')).toBeInTheDocument()
    for (const topic of SUGGESTIONS) {
      expect(screen.getByRole('link', { name: topic.name })).toHaveAttribute(
        'href', `/topic/${topic.slug}`
      )
    }
  })

  it('las acciones llevan a /write y /topics', () => {
    renderWithIntl(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(screen.getByRole('link', { name: 'Escríbela tú' })).toHaveAttribute(
      'href', '/write'
    )
    expect(screen.getByRole('link', { name: 'Explorar temas' })).toHaveAttribute(
      'href', '/topics'
    )
  })

  it('la ilustración es decorativa (aria-hidden, sin alt útil)', () => {
    renderWithIntl(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('sin sugerencias omite la fila TRY sin romper', () => {
    renderWithIntl(<SearchEmptyState suggestions={[]} />)
    expect(screen.queryByText('PRUEBA')).toBeNull()
    expect(
      screen.getByRole('heading', { name: 'Buscamos por todas partes' })
    ).toBeInTheDocument()
  })
})
