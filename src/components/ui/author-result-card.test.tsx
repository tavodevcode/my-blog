import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AuthorResultCard } from './author-result-card'

const AUTHOR = {
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
  stories: 4,
}

describe('AuthorResultCard', () => {
  it('lleva la clase de hover-lift (microinteracción f26)', () => {
    render(<AuthorResultCard author={AUTHOR} />)
    expect(screen.getByRole('article')).toHaveClass('motion-hover-lift')
  })

  it('la card navega al perfil del autor vía el link del nombre', () => {
    render(<AuthorResultCard author={AUTHOR} />)
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toHaveAttribute(
      'href', '/author/mayalinde'
    )
  })

  it('el avatar lleva el view-transition-name del username (shared element, f25)', () => {
    const { container } = render(<AuthorResultCard author={{ ...AUTHOR, username: 'unique-user' }} />)
    expect(container.querySelector('img')?.getAttribute('style')).toContain(
      'view-transition-name: author-avatar-unique-user'
    )
  })

  it('el avatar lleva el nombre del autor como alt (retrato no decorativo, A-001)', () => {
    render(<AuthorResultCard author={AUTHOR} />)
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('muestra el conteo real de stories con plural correcto', () => {
    render(<AuthorResultCard author={AUTHOR} />)
    expect(screen.getByText('Wrote 4 stories')).toBeInTheDocument()
  })

  it('usa singular para un único story', () => {
    render(<AuthorResultCard author={{ ...AUTHOR, stories: 1 }} />)
    expect(screen.getByText('Wrote 1 story')).toBeInTheDocument()
  })

  it('el Follow es un disabled honesto que explica por qué', () => {
    render(<AuthorResultCard author={AUTHOR} />)
    const follow = screen.getByRole('button', { name: 'Follow' })
    expect(follow).toBeDisabled()
    expect(follow).toHaveAttribute('title', 'Following authors is not available yet')
  })

  it('sin avatar no rompe: placeholder decorativo en su lugar', () => {
    render(<AuthorResultCard author={{ ...AUTHOR, avatar_url: null }} />)
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('sin username no renderiza un link roto (guarda f33): nombre como texto', () => {
    render(<AuthorResultCard author={{ ...AUTHOR, username: '' }} />)
    expect(screen.getByText('Maya Linde')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('en mobile la card es full-width con chevron y sin Follow (frame qadJm, f22)', () => {
    const { container } = render(<AuthorResultCard author={AUTHOR} />)
    expect(container.querySelector('article')).toHaveClass('max-md:w-full')
    expect(screen.getByRole('button', { name: 'Follow' })).toHaveClass('max-md:hidden')
    const chevron = container.querySelector('svg.lucide-chevron-right')
    expect(chevron).toHaveAttribute('aria-hidden', 'true')
    expect(chevron).toHaveClass('hidden', 'max-md:block')
  })
})
