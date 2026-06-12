import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SearchEmptyState } from './search-empty-state'

const SUGGESTIONS = [
  { name: 'Essays', slug: 'essays' },
  { name: 'Memoir', slug: 'memoir' },
  { name: 'Poetry', slug: 'poetry' },
]

describe('SearchEmptyState', () => {
  it('muestra el título del diseño "We looked everywhere" y el texto de ayuda', () => {
    render(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(
      screen.getByRole('heading', { name: 'We looked everywhere' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/No stories about that yet\. Try different words/)
    ).toBeInTheDocument()
  })

  it('TRY enlaza las sugerencias a sus topic pages reales', () => {
    render(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(screen.getByText('TRY')).toBeInTheDocument()
    for (const topic of SUGGESTIONS) {
      expect(screen.getByRole('link', { name: topic.name })).toHaveAttribute(
        'href', `/topic/${topic.slug}`
      )
    }
  })

  it('las acciones llevan a /write y /topics', () => {
    render(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(screen.getByRole('link', { name: 'Write it yourself' })).toHaveAttribute(
      'href', '/write'
    )
    expect(screen.getByRole('link', { name: 'Browse topics' })).toHaveAttribute(
      'href', '/topics'
    )
  })

  it('la ilustración es decorativa (aria-hidden, sin alt útil)', () => {
    render(<SearchEmptyState suggestions={SUGGESTIONS} />)
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('sin sugerencias omite la fila TRY sin romper', () => {
    render(<SearchEmptyState suggestions={[]} />)
    expect(screen.queryByText('TRY')).toBeNull()
    expect(
      screen.getByRole('heading', { name: 'We looked everywhere' })
    ).toBeInTheDocument()
  })
})
