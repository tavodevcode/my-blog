import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ArticlePost } from './post-article'
import { PostArticle } from './post-article'

// 4 párrafos separados por línea en blanco, como el content plano del seed.
const PARAGRAPHS = [
  'El faro solo se apaga cuando alguien deja de mirarlo.',
  'Aprendí a contar las olas en grupos de siete, como me enseñó Aldo.',
  'No hay automatización en la isla: cada cuatro horas, alguien sube.',
  'La atención, me dijo, no es un talento. Es un turno que aceptas cubrir.',
]
const CONTENT = PARAGRAPHS.join('\n\n')

function makePost (overrides: Partial<ArticlePost> = {}): ArticlePost {
  return {
    title: 'What the lighthouse keeper taught me about attention',
    excerpt: 'Three weeks on a rock in the North Atlantic with no signal.',
    content: CONTENT,
    cover_image: '/images/generated-1781129325239.png',
    published_at: '2026-06-08T09:00:00Z',
    author: {
      name: 'Marta Ellison',
      bio: 'Writes about remote places and the people who keep them running.',
      avatar_url: '/images/generated-1781140626268.png',
    },
    topics: [
      { name: 'Essays', slug: 'essays' },
      { name: 'Slow living', slug: 'slow-living' },
    ],
    ...overrides,
  }
}

describe('PostArticle', () => {
  it('renderiza el artículo con el título como h1 Playfair 48 centrado', () => {
    render(<PostArticle post={makePost()} />)
    expect(screen.getByRole('article')).toBeInTheDocument()
    const title = screen.getByRole('heading', {
      level: 1,
      name: 'What the lighthouse keeper taught me about attention',
    })
    expect(title).toHaveClass('font-heading', 'text-5xl', 'font-bold', 'text-center')
  })

  it('muestra el byline con fecha CON año ("Jun 8, 2026 · 1 min read") y avatar 44', () => {
    const { container } = render(<PostArticle post={makePost()} />)
    // El nombre aparece dos veces (byline + bio card): el del byline es el <span>.
    const bylineName = screen
      .getAllByText('Marta Ellison')
      .find((element) => element.tagName === 'SPAN')
    expect(bylineName).toHaveClass('font-caption')
    expect(screen.getByText('Jun 8, 2026 · 1 min read')).toHaveClass('text-text-muted')
    expect(container.querySelector('img[width="44"]')).not.toBeNull()
  })

  it('parte el content plano en párrafos Inter 17/1.7 por línea en blanco', () => {
    render(<PostArticle post={makePost()} />)
    for (const paragraph of PARAGRAPHS) {
      expect(screen.getByText(paragraph)).toHaveClass(
        'font-body', 'text-[17px]', 'leading-[1.7]'
      )
    }
  })

  it('el foot muestra pills de TODOS los topics y ninguna es link', () => {
    render(<PostArticle post={makePost()} />)
    // Essays aparece dos veces: header (topic principal) + tag row del foot.
    expect(screen.getAllByText('Essays')).toHaveLength(2)
    expect(screen.getByText('Slow living')).toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('la bio card muestra nombre (h2) y bio del autor', () => {
    render(<PostArticle post={makePost()} />)
    expect(
      screen.getByRole('heading', { level: 2, name: 'Marta Ellison' })
    ).toHaveClass('font-heading')
    expect(
      screen.getByText('Writes about remote places and the people who keep them running.')
    ).toBeInTheDocument()
  })

  it('Follow es el único botón: deshabilitado honesto con title explicativo', () => {
    render(<PostArticle post={makePost()} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveAccessibleName('Follow')
    expect(buttons[0]).toBeDisabled()
    expect(buttons[0]).toHaveAttribute('title', 'Following authors is not available yet')
  })

  it('los iconos bookmark/share/ellipsis del byline son decorativos (aria-hidden)', () => {
    const { container } = render(<PostArticle post={makePost()} />)
    const iconRow = container.querySelector('div[aria-hidden="true"].text-text-secondary')
    expect(iconRow).not.toBeNull()
    expect(iconRow?.querySelectorAll('svg')).toHaveLength(3)
  })

  it('sin cover_image deja el placeholder surface-secondary con shadow-featured', () => {
    const { container } = render(<PostArticle post={makePost({ cover_image: null })} />)
    const hero = container.querySelector('.shadow-featured')
    expect(hero).toHaveClass('h-[460px]', 'w-[860px]', 'rounded-xl', 'bg-surface-secondary')
    expect(hero?.querySelector('img')).toBeNull()
  })

  it('sin published_at el byline muestra solo el tiempo de lectura', () => {
    render(<PostArticle post={makePost({ published_at: null })} />)
    expect(screen.getByText('1 min read')).toBeInTheDocument()
  })
})
