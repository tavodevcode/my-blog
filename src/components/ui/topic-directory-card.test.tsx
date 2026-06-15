import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TopicDirectoryCard } from './topic-directory-card'

const TOPIC = {
  name: 'Essays',
  slug: 'essays',
  description: 'Slow arguments and longer thoughts, given room to breathe.',
  stories: 7,
}

describe('TopicDirectoryCard', () => {
  it('lleva las clases de microinteracción: entrada animada + hover-lift (f26)', () => {
    render(<TopicDirectoryCard topic={TOPIC} />)
    expect(screen.getByRole('article')).toHaveClass('motion-card-rise', 'motion-hover-lift')
  })

  it('la card navega al topic vía el link estirado del nombre', () => {
    render(<TopicDirectoryCard topic={TOPIC} />)
    const link = screen.getByRole('link', { name: 'Essays' })
    expect(link).toHaveAttribute('href', '/topic/essays')
    // Stretched link: la card entera es clicable (patrón de la Author Card).
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
  })

  it('muestra el conteo de stories como badge (TagPill) con plural correcto', () => {
    render(<TopicDirectoryCard topic={TOPIC} />)
    expect(screen.getByText('7 stories')).toBeInTheDocument()
  })

  it('usa singular para un único story', () => {
    render(<TopicDirectoryCard topic={{ ...TOPIC, stories: 1 }} />)
    expect(screen.getByText('1 story')).toBeInTheDocument()
  })

  it('soporta cero stories (un topic vacío sigue siendo una sección válida)', () => {
    render(<TopicDirectoryCard topic={{ ...TOPIC, stories: 0 }} />)
    expect(screen.getByText('0 stories')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Essays' })).toBeInTheDocument()
  })

  it('muestra la descripción con line-clamp de 2 líneas', () => {
    render(<TopicDirectoryCard topic={TOPIC} />)
    expect(screen.getByText(TOPIC.description)).toHaveClass('line-clamp-2')
  })

  it('sin descripción no renderiza párrafo huérfano', () => {
    render(<TopicDirectoryCard topic={{ ...TOPIC, description: null }} />)
    expect(screen.queryByText(TOPIC.description)).toBeNull()
    expect(screen.getByRole('link', { name: 'Essays' })).toBeInTheDocument()
  })

  it('descripción vacía tampoco renderiza párrafo huérfano', () => {
    render(<TopicDirectoryCard topic={{ ...TOPIC, description: '' }} />)
    const link = screen.getByRole('link', { name: 'Essays' })
    expect(link.closest('article')?.querySelectorAll('p')).toHaveLength(0)
  })

  it('lleva el chevron decorativo como afordancia de navegación', () => {
    const { container } = render(<TopicDirectoryCard topic={TOPIC} />)
    const chevron = container.querySelector('svg.lucide-chevron-right')
    expect(chevron).toHaveAttribute('aria-hidden', 'true')
  })
})
