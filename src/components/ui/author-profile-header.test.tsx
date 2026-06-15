import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AuthorProfileHeaderProps } from './author-profile-header'
import { AuthorProfileHeader } from './author-profile-header'

function makeProps (overrides: Partial<AuthorProfileHeaderProps> = {}): AuthorProfileHeaderProps {
  return {
    author: {
      username: 'mayalinde',
      name: 'Maya Linde',
      bio: 'Ensayista. Escribo sobre ríos, mapas y la memoria de los lugares.',
      avatar_url: '/images/generated-1781140626268.png',
    },
    stats: { stories: 4, claps: 17 },
    ...overrides,
  }
}

describe('AuthorProfileHeader', () => {
  it('renderiza el nombre como h1 Playfair 42 y la bio centrada w520', () => {
    render(<AuthorProfileHeader {...makeProps()} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Maya Linde' })
    ).toHaveClass('font-heading', 'text-[42px]', 'font-bold')
    expect(
      screen.getByText('Ensayista. Escribo sobre ríos, mapas y la memoria de los lugares.')
    ).toHaveClass('w-[520px]', 'text-center', 'font-body')
  })

  it('muestra stats REALES "4 stories · 17 claps" (sin followers/following fake)', () => {
    render(<AuthorProfileHeader {...makeProps()} />)
    const stats = screen.getByText(/4 stories/)
    expect(stats).toHaveTextContent('4 stories')
    expect(stats).toHaveTextContent('17 claps')
    expect(stats).toHaveClass('font-caption', 'text-[13px]')
    expect(screen.queryByText(/followers/)).toBeNull()
    expect(screen.queryByText(/following/)).toBeNull()
  })

  it('pluraliza honesto: "1 story · 1 clap"', () => {
    render(<AuthorProfileHeader {...makeProps({ stats: { stories: 1, claps: 1 } })} />)
    const stats = screen.getByText(/1 story/)
    expect(stats).toHaveTextContent('1 story')
    expect(stats).toHaveTextContent('1 clap')
    expect(stats).not.toHaveTextContent('claps')
  })

  it('Follow y Message son deshabilitados honestos con title', () => {
    render(<AuthorProfileHeader {...makeProps()} />)
    const follow = screen.getByRole('button', { name: 'Follow' })
    expect(follow).toBeDisabled()
    expect(follow).toHaveAttribute('title', 'Following authors is not available yet')

    const message = screen.getByRole('button', { name: 'Message' })
    expect(message).toBeDisabled()
    expect(message).toHaveAttribute('title', 'Messaging authors is not available yet')
  })

  it('el avatar mide 116 con stroke crayon 2; sin avatar deja placeholder', () => {
    const { container, rerender } = render(<AuthorProfileHeader {...makeProps()} />)
    const avatar = container.querySelector('img[width="116"]')
    expect(avatar).toHaveClass('border-2', 'border-crayon', 'shadow-crayon')

    rerender(
      <AuthorProfileHeader
        {...makeProps({ author: { username: 'mayalinde', name: 'Maya Linde', bio: null, avatar_url: null } })}
      />
    )
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('span.bg-surface-secondary')).toHaveClass(
      'h-[116px]', 'w-[116px]', 'rounded-full'
    )
  })

  it('sin avatar el placeholder es un monograma accesible, no un círculo aria-hidden vacío (A-005)', () => {
    render(
      <AuthorProfileHeader
        {...makeProps({ author: { username: 'mayalinde', name: 'Maya Linde', bio: null, avatar_url: null } })}
      />
    )
    // El retrato primario del autor expone una alternativa textual (role img +
    // aria-label) y el monograma visible con la inicial del nombre.
    const placeholder = screen.getByRole('img', { name: 'Maya Linde, sin foto de perfil' })
    expect(placeholder).toHaveTextContent('M')
    expect(placeholder).not.toHaveAttribute('aria-hidden')
  })

  it('el big avatar lleva el view-transition-name del username (destino del shared element, f25)', () => {
    const { container } = render(<AuthorProfileHeader {...makeProps({ author: { username: 'unique-user', name: 'Maya Linde', bio: null, avatar_url: '/images/generated-1781140626268.png' } })} />)
    const avatar = container.querySelector('img[width="116"]')
    expect(avatar?.getAttribute('style')).toContain('view-transition-name: author-avatar-unique-user')
  })

  it('sin avatar el placeholder conserva el view-transition-name del username (f25)', () => {
    const { container } = render(
      <AuthorProfileHeader {...makeProps({ author: { username: 'unique-user', name: 'Maya Linde', bio: null, avatar_url: null } })} />
    )
    const placeholder = container.querySelector('span.bg-surface-secondary')
    expect(placeholder?.getAttribute('style')).toContain('view-transition-name: author-avatar-unique-user')
  })

  it('los 3 sparkles son decorativos (aria-hidden)', () => {
    const { container } = render(<AuthorProfileHeader {...makeProps()} />)
    const sparkles = container.querySelectorAll('svg.lucide-sparkle[aria-hidden="true"]')
    expect(sparkles).toHaveLength(3)
  })

  it('los sparkles son solo-desktop: sus posiciones absolutas desbordarían a 390px (f22)', () => {
    const { container } = render(<AuthorProfileHeader {...makeProps()} />)
    for (const sparkle of container.querySelectorAll('svg.lucide-sparkle')) {
      expect(sparkle).toHaveClass('max-md:hidden')
    }
  })

  it('en mobile el avatar baja a 92 vía CSS vars (M Profile Header tC60Z, f22)', () => {
    const { container } = render(<AuthorProfileHeader {...makeProps()} />)
    const avatar = container.querySelector('img')
    expect(avatar).toHaveClass('max-md:h-[var(--avatar-size-m)]')
    expect((avatar as HTMLElement).style.getPropertyValue('--avatar-size-m')).toBe('92px')
  })
})
