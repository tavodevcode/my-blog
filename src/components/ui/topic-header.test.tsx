import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { TopicHeader } from './topic-header'

const TOPIC = {
  slug: 'essays',
  name: 'Essays',
  description: 'Personal, slow-cooked nonfiction about things that refuse to be hurried.',
}

const RELATED = [
  { name: 'Slow living', slug: 'slow-living' },
  { name: 'Letters', slug: 'letters' },
]

function renderHeader (overrides: Partial<Parameters<typeof TopicHeader>[0]> = {}) {
  return renderWithIntl(
    <TopicHeader
      topic={TOPIC}
      stats={{ stories: 142, writers: 38 }}
      related={RELATED}
      crestSrc='/images/generated-1781129325239.png'
      {...overrides}
    />
  )
}

describe('TopicHeader', () => {
  it('renderiza kicker TOPIC, nombre como h1 Playfair 54 y descripción centrada', () => {
    renderHeader()
    expect(screen.getByText('TEMA')).toHaveClass('font-caption', 'text-text-muted')
    const title = screen.getByRole('heading', { level: 1, name: 'Essays' })
    expect(title).toHaveClass('font-heading', 'text-[54px]', 'font-bold')
    expect(screen.getByText(TOPIC.description)).toHaveClass(
      'font-body', 'text-base', 'text-center', 'w-[520px]'
    )
  })

  it('el crest es decorativo (aria-hidden) con rotación y combo crayon', () => {
    const { container } = renderHeader()
    const crest = container.querySelector('[aria-hidden="true"].rotate-2')
    expect(crest).toHaveClass(
      'h-[92px]', 'w-[92px]', 'rounded-xl', 'border-crayon', 'shadow-crayon'
    )
    expect(crest?.querySelector('img')).not.toBeNull()
  })

  it('muestra stats reales "N stories · N writers" en Geist 13', () => {
    renderHeader()
    const stats = screen.getByText(/142 historias/)
    expect(stats).toHaveClass('font-caption', 'text-[13px]')
    expect(stats).toHaveTextContent('38 autores')
  })

  it('singulariza las stats cuando hay 1 story / 1 writer', () => {
    renderHeader({ stats: { stories: 1, writers: 1 } })
    const stats = screen.getByText(/1 historia/)
    expect(stats).toHaveTextContent('1 autor')
    expect(stats).not.toHaveTextContent('autores')
  })

  it('Follow topic y Share están deshabilitados honestos con title', () => {
    renderHeader()
    const follow = screen.getByRole('button', { name: 'Seguir tema' })
    expect(follow).toBeDisabled()
    expect(follow).toHaveAttribute('title', 'Seguir temas aún no está disponible')
    const share = screen.getByRole('button', { name: 'Compartir' })
    expect(share).toBeDisabled()
    expect(share).toHaveAttribute('title', 'Compartir aún no está disponible')
  })

  it('RELATED enlaza cada topic relacionado a su /topic/[slug]', () => {
    renderHeader()
    expect(screen.getByText('RELACIONADOS')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Slow living' })).toHaveAttribute(
      'href', '/topic/slow-living'
    )
    expect(screen.getByRole('link', { name: 'Letters' })).toHaveAttribute(
      'href', '/topic/letters'
    )
  })

  it('crest y título llevan el view-transition-name del slug (shared element, f25)', () => {
    const { container } = renderHeader({ topic: { slug: 'unique-topic', name: 'Essays', description: null } })
    const crest = container.querySelector('div[aria-hidden="true"].rounded-xl')
    expect(crest?.getAttribute('style')).toContain('view-transition-name: topic-crest-unique-topic')
    const title = screen.getByRole('heading', { level: 1, name: 'Essays' })
    expect(title.getAttribute('style')).toContain('view-transition-name: topic-title-unique-topic')
  })

  it('sin relacionados omite la fila RELATED; sin descripción no deja <p> vacío', () => {
    renderHeader({
      related: [],
      topic: { slug: 'essays', name: 'Essays', description: null },
    })
    expect(screen.queryByText('RELACIONADOS')).toBeNull()
    expect(screen.queryByText(TOPIC.description)).toBeNull()
  })
})
