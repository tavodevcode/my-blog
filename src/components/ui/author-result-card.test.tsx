import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithIntl } from '@/test/render-intl'
import { AuthorResultCard } from './author-result-card'
import type { AuthorResultCardProps } from './author-result-card'

// El FollowButton de la card (f52) es un client island que importa las Server
// Actions de follow: aquí se mockean (su comportamiento tiene tests propios en
// follow-button.test.tsx).
vi.mock('@/lib/actions/follow', () => ({
  followAuthorAction: vi.fn(),
  unfollowAuthorAction: vi.fn(),
}))

const AUTHOR = {
  id: 'author-maya',
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
  stories: 4,
}

// Render por defecto: viewer anónimo (ve el botón Follow, estado no-seguido).
function renderCard (props: Partial<AuthorResultCardProps> = {}) {
  return renderWithIntl(
    <AuthorResultCard
      author={AUTHOR}
      viewerId={null}
      isFollowing={false}
      {...props}
    />
  )
}

describe('AuthorResultCard', () => {
  it('lleva la clase de hover-lift (microinteracción f26)', () => {
    renderCard()
    expect(screen.getByRole('article')).toHaveClass('motion-hover-lift')
  })

  it('la card navega al perfil del autor vía el link del nombre', () => {
    renderCard()
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toHaveAttribute(
      'href', '/author/mayalinde'
    )
  })

  it('el avatar lleva el view-transition-name del username (shared element, f25)', () => {
    const { container } = renderCard({ author: { ...AUTHOR, username: 'unique-user' } })
    expect(container.querySelector('img')?.getAttribute('style')).toContain(
      'view-transition-name: author-avatar-unique-user'
    )
  })

  it('el avatar lleva el nombre del autor como alt (retrato no decorativo, A-001)', () => {
    renderCard()
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('muestra el conteo real de stories con plural correcto', () => {
    renderCard()
    expect(screen.getByText('Escribió 4 historias')).toBeInTheDocument()
  })

  it('usa singular para un único story', () => {
    renderCard({ author: { ...AUTHOR, stories: 1 } })
    expect(screen.getByText('Escribió 1 historia')).toBeInTheDocument()
  })

  it('cablea el FollowButton real (f52), no un disabled honesto', () => {
    renderCard()
    // Ya no es un <button disabled>: es el FollowButton de la f48 (label
    // "Follow {autor}", habilitado; anónimo → la action redirige a /signin).
    const follow = screen.getByRole('button', { name: 'Seguir a Maya Linde' })
    expect(follow).toBeEnabled()
    expect(follow).toHaveAttribute('aria-pressed', 'false')
    // Va por encima del stretched link (z-10 en el wrapper) y es solo-desktop.
    const wrapper = follow.closest('span.z-10')
    expect(wrapper).not.toBeNull()
    expect(wrapper).toHaveClass('max-md:hidden')
  })

  it('refleja el estado Following cuando el viewer ya sigue al autor (f52)', () => {
    renderCard({ viewerId: 'viewer-1', isFollowing: true })
    const follow = screen.getByRole('button', { name: 'Siguiendo a Maya Linde' })
    expect(follow).toHaveTextContent('Siguiendo')
    expect(follow).toHaveAttribute('aria-pressed', 'true')
  })

  it('no muestra el botón Follow en la card del propio viewer (f52)', () => {
    // viewer === autor: no te sigues a ti mismo (mismo criterio que el perfil).
    renderCard({ viewerId: AUTHOR.id })
    expect(screen.queryByRole('button', { name: /^(Seguir a|Siguiendo a) Maya Linde$/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('sin avatar no rompe: placeholder decorativo en su lugar', () => {
    renderCard({ author: { ...AUTHOR, avatar_url: null } })
    expect(screen.getByRole('link', { name: 'Maya Linde' })).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('sin username no renderiza un link roto ni botón Follow (guarda f33/f52): nombre como texto', () => {
    renderCard({ author: { ...AUTHOR, username: '' } })
    expect(screen.getByText('Maya Linde')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('en mobile la card es full-width con chevron y sin Follow (frame qadJm, f22)', () => {
    const { container } = renderCard()
    expect(container.querySelector('article')).toHaveClass('max-md:w-full')
    const wrapper = screen.getByRole('button', { name: 'Seguir a Maya Linde' }).closest('span.z-10')
    expect(wrapper).toHaveClass('max-md:hidden')
    const chevron = container.querySelector('svg.lucide-chevron-right')
    expect(chevron).toHaveAttribute('aria-hidden', 'true')
    expect(chevron).toHaveClass('hidden', 'max-md:block')
  })
})
