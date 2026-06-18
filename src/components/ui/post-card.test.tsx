import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { PostCardPost } from './post-card'
import { renderWithIntl } from '@/test/render-intl'
import { PostCard } from './post-card'

// El BookmarkButton (f11) importa las Server Actions: mock (tiene tests propios).
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))

// 440 palabras a 220 wpm -> "2 min read"
const CONTENT_440_WORDS = Array.from({ length: 440 }, (_, i) => `palabra${i}`).join(' ')

function makePost (overrides: Partial<PostCardPost> = {}): PostCardPost {
  return {
    id: 'post-morning-pages',
    slug: 'the-quiet-craft-of-morning-pages',
    title: 'The quiet craft of morning pages',
    excerpt: 'How a daily writing ritual rewires the way you notice the world.',
    content: CONTENT_440_WORDS,
    cover_image: '/images/generated-1781129325239.png',
    published_at: '2026-06-04T09:00:00Z',
    author: {
      name: 'June Okafor',
      avatar_url: '/images/generated-1781140626268.png',
    },
    topics: [{ name: 'Design', slug: 'design' }],
    ...overrides,
  }
}

describe('PostCard', () => {
  it('renderiza el post como article con título, tag y excerpt', () => {
    renderWithIntl(<PostCard post={makePost()} />)
    expect(screen.getByRole('article')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'The quiet craft of morning pages' })
    ).toBeInTheDocument()
    expect(screen.getByText('Design')).toHaveClass('bg-accent-secondary')
    expect(
      screen.getByText('How a daily writing ritual rewires the way you notice the world.')
    ).toBeInTheDocument()
  })

  it('enlaza a /post/[slug] con el título como nombre accesible, sin links anidados', () => {
    renderWithIntl(<PostCard post={makePost()} />)
    // Dos links hermanos desde la f13: el título (stretched, navega al post)
    // y el TagPill (navega al topic). Nunca uno dentro del otro.
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(2)
    const titleLink = screen.getByRole('link', { name: 'The quiet craft of morning pages' })
    expect(titleLink).toHaveAttribute('href', '/post/the-quiet-craft-of-morning-pages')
    const pillLink = screen.getByRole('link', { name: 'Design' })
    expect(titleLink.contains(pillLink)).toBe(false)
    expect(pillLink.contains(titleLink)).toBe(false)
  })

  it('el TagPill enlaza a /topic/[slug] elevado con z-10 sobre el stretched link', () => {
    renderWithIntl(<PostCard post={makePost()} />)
    const pillLink = screen.getByRole('link', { name: 'Design' })
    expect(pillLink).toHaveAttribute('href', '/topic/design')
    expect(pillLink).toHaveClass('z-10', 'relative', 'bg-accent-secondary')
  })

  it('muestra la meta del diseño: autor + "4 jun · 2 min de lectura" con avatar 28', () => {
    const { container } = renderWithIntl(<PostCard post={makePost()} />)
    expect(screen.getByText('June Okafor')).toHaveClass('font-caption')
    expect(screen.getByText('4 jun · 2 min de lectura')).toHaveClass('text-text-muted')
    const avatar = container.querySelector('img[width="28"]')
    expect(avatar).not.toBeNull()
  })

  it('el avatar del autor lleva el nombre como alt (retrato no decorativo, A-001)', () => {
    renderWithIntl(<PostCard post={makePost()} />)
    expect(screen.getByRole('img', { name: 'June Okafor' })).toHaveAttribute('width', '28')
  })

  it('el título usa Playfair 24/700 y el excerpt Inter 14', () => {
    renderWithIntl(<PostCard post={makePost()} />)
    const title = screen.getByRole('heading', { level: 3 })
    expect(title).toHaveClass('font-heading', 'text-2xl', 'font-bold')
    expect(
      screen.getByText('How a daily writing ritual rewires the way you notice the world.')
    ).toHaveClass('font-body', 'text-sm')
  })

  it('sin cover_image deja el placeholder surface-secondary (sin <img> de cover)', () => {
    const { container } = renderWithIntl(<PostCard post={makePost({ cover_image: null })} />)
    const cover = container.querySelector('.bg-surface-secondary')
    expect(cover).not.toBeNull()
    expect(cover).toHaveClass('rounded-xl', 'h-[220px]')
    expect(cover?.querySelector('img')).toBeNull()
  })

  it('portada y título llevan el view-transition-name derivado del slug (shared element, f25)', () => {
    const { container } = renderWithIntl(<PostCard post={makePost({ slug: 'unique-slug-x' })} />)
    const cover = container.querySelector('.bg-surface-secondary')
    expect(cover?.getAttribute('style')).toContain('view-transition-name: post-cover-unique-slug-x')
    const title = screen.getByRole('heading', { level: 3 })
    expect(title.getAttribute('style')).toContain('view-transition-name: post-title-unique-slug-x')
  })

  it('lleva las clases de microinteracción: entrada animada + hover-lift crayon (f26)', () => {
    renderWithIntl(<PostCard post={makePost()} />)
    const article = screen.getByRole('article')
    expect(article).toHaveClass('motion-card-rise', 'motion-hover-lift-crayon')
  })

  it('marca la portada como motion-cover para la sombra crayon del hover-lift (f26)', () => {
    const { container } = renderWithIntl(<PostCard post={makePost({ cover_image: null })} />)
    expect(container.querySelector('.bg-surface-secondary')).toHaveClass('motion-cover')
  })

  it('sin published_at muestra solo el tiempo de lectura', () => {
    renderWithIntl(<PostCard post={makePost({ published_at: null })} />)
    expect(screen.getByText('2 min de lectura')).toBeInTheDocument()
  })

  it('la prop meta sustituye "fecha · min read" (cards de Your Library, f17)', () => {
    renderWithIntl(<PostCard post={makePost()} meta='Saved 2 days ago' />)
    expect(screen.getByText('Saved 2 days ago')).toHaveClass('text-text-muted')
    expect(screen.queryByText('4 jun · 2 min de lectura')).toBeNull()
  })

  it('la fila Meta lleva el bookmark discreto (18px, ml-auto) sin guardar por defecto', () => {
    const { container } = renderWithIntl(<PostCard post={makePost()} />)
    const bookmark = screen.getByRole('button', {
      name: 'Guardar The quiet craft of morning pages',
    })
    expect(bookmark).toHaveAttribute('aria-pressed', 'false')
    expect(bookmark.parentElement).toHaveClass('ml-auto', 'relative')
    expect(container.querySelector('button svg')).toHaveClass('h-[18px]', 'w-[18px]')
  })

  it('bookmarked=true pinta el bookmark guardado (pressed, accent, fill)', () => {
    renderWithIntl(<PostCard post={makePost()} bookmarked />)
    const bookmark = screen.getByRole('button', {
      name: 'Guardar The quiet craft of morning pages',
    })
    expect(bookmark).toHaveAttribute('aria-pressed', 'true')
    expect(bookmark).toHaveClass('text-accent-primary')
  })
})
