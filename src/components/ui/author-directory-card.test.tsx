import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AuthorDirectoryCard } from './author-directory-card'

const AUTHOR = {
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
  bio: 'Ensayista. Escribo sobre ríos, mapas y la memoria de los lugares.',
  stories: 4,
  claps: 12,
}

describe('AuthorDirectoryCard', () => {
  it('lleva las clases de microinteracción: entrada animada + hover-lift (f26)', () => {
    render(<AuthorDirectoryCard author={AUTHOR} />)
    expect(screen.getByRole('article')).toHaveClass('motion-card-rise', 'motion-hover-lift')
  })

  it('la card navega al perfil del autor vía el link estirado del nombre', () => {
    render(<AuthorDirectoryCard author={AUTHOR} />)
    const link = screen.getByRole('link', { name: 'Maya Linde' })
    expect(link).toHaveAttribute('href', '/author/mayalinde')
    // Stretched link: la card entera es clicable (patrón f14).
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
  })

  it('el avatar lleva el view-transition-name del username (shared element, f25)', () => {
    const { container } = render(<AuthorDirectoryCard author={{ ...AUTHOR, username: 'unique-user' }} />)
    expect(container.querySelector('img')?.getAttribute('style')).toContain(
      'view-transition-name: author-avatar-unique-user'
    )
  })

  it('el avatar lleva el nombre del autor como alt (retrato no decorativo, A-001)', () => {
    render(<AuthorDirectoryCard author={AUTHOR} />)
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('muestra la bio con line-clamp de 2 líneas', () => {
    render(<AuthorDirectoryCard author={AUTHOR} />)
    expect(screen.getByText(AUTHOR.bio)).toHaveClass('line-clamp-2')
  })

  it('sin bio no renderiza párrafo huérfano', () => {
    render(<AuthorDirectoryCard author={{ ...AUTHOR, bio: null }} />)
    expect(screen.queryByText(AUTHOR.bio)).toBeNull()
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('muestra los stats reales "N stories · N claps" con plural correcto', () => {
    render(<AuthorDirectoryCard author={AUTHOR} />)
    expect(screen.getByText('4 stories · 12 claps')).toBeInTheDocument()
  })

  it('usa singular para un único story y un único clap', () => {
    render(<AuthorDirectoryCard author={{ ...AUTHOR, stories: 1, claps: 1 }} />)
    expect(screen.getByText('1 story · 1 clap')).toBeInTheDocument()
  })

  it('el Follow es un disabled honesto por encima del link (z-10)', () => {
    render(<AuthorDirectoryCard author={AUTHOR} />)
    const follow = screen.getByRole('button', { name: 'Follow' })
    expect(follow).toBeDisabled()
    expect(follow).toHaveAttribute('title', 'Following authors is not available yet')
    expect(follow).toHaveClass('z-10')
  })

  it('sin avatar no rompe: placeholder decorativo en su lugar', () => {
    render(<AuthorDirectoryCard author={{ ...AUTHOR, avatar_url: null }} />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('sin username no renderiza un link roto (guarda f33): nombre como texto', () => {
    render(<AuthorDirectoryCard author={{ ...AUTHOR, username: '' }} />)
    expect(screen.getByText('Maya Linde')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('en mobile la card es una fila con chevron y sin Follow (frame xUDZJ, f22)', () => {
    const { container } = render(<AuthorDirectoryCard author={AUTHOR} />)
    expect(container.querySelector('article')).toHaveClass('max-md:flex-row', 'max-md:text-left')
    expect(screen.getByRole('button', { name: 'Follow' })).toHaveClass('max-md:hidden')
    const chevron = container.querySelector('svg.lucide-chevron-right')
    expect(chevron).toHaveAttribute('aria-hidden', 'true')
    expect(chevron).toHaveClass('hidden', 'max-md:block')
  })
})
