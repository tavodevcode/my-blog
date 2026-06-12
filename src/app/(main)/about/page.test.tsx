import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AboutPage, { generateMetadata } from './page'

// Página 100% estática (frame m30S7a): se verifica el copy EXACTO del diseño,
// incluidos los números de marketing (precedente trust line f6). El caso
// "About activo en el nav en /about" vive en top-nav.test.tsx (it.each).

const PAGE_INTRO =
  'gusblog is a small publishing house disguised as a website. No feeds that never end, no metrics that shout. Just writers who take their time, and readers who appreciate that.'

describe('About (/about)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro exacta del diseño', () => {
    render(<AboutPage />)
    expect(screen.getByText('ABOUT GUSBLOG')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', {
      level: 1, name: 'A quiet corner of the internet',
    })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('la About Plate es decorativa: aria-hidden, rotada, con crayon y la ilustración', () => {
    const { container } = render(<AboutPage />)
    const plate = container.querySelector('div[aria-hidden="true"].rotate-\\[1\\.5deg\\]')
    expect(plate).not.toBeNull()
    expect(plate).toHaveClass('rounded-xl', 'border-crayon', 'shadow-crayon')
    const illustration = plate?.querySelector('img')
    expect(illustration?.getAttribute('src')).toContain('generated-1781142970070')
    expect(illustration).toHaveAttribute('alt', '')
  })

  it('Values: 3 cards con los títulos y descripciones exactos del diseño', () => {
    render(<AboutPage />)
    const values = screen.getByRole('region', { name: 'Our quiet terms' })
    expect(
      within(values).getByRole('heading', { level: 2, name: 'Our quiet terms' })
    ).toBeInTheDocument()

    const cards = within(values).getAllByRole('article')
    expect(cards).toHaveLength(3)

    const expected: Array<[string, string]> = [
      ['Be kind', 'Comments are letters, not megaphones. We edit for warmth and read twice before replying.'],
      ['Write honestly', 'No growth hacks, no content strategies. Write the thing you would want to find.'],
      ['No noise', 'One newsletter a week. No pop-ups, no autoplay, nothing that blinks at you.'],
    ]
    expected.forEach(([title, description], index) => {
      const card = cards[index]
      expect(within(card).getByRole('heading', { level: 3, name: title })).toHaveClass('font-heading')
      expect(within(card).getByText(description)).toBeInTheDocument()
    })
  })

  it('cada Value Card lleva su Value Mark: crayon circle accent-secondary con icono', () => {
    render(<AboutPage />)
    const cards = within(screen.getByRole('region', { name: 'Our quiet terms' }))
      .getAllByRole('article')
    for (const card of cards) {
      const circle = card.querySelector('svg[viewBox="0 0 32 32"] path')
      expect(circle).toHaveClass('fill-accent-secondary', 'stroke-crayon')
    }
  })

  it('Numbers row: los 3 números de marketing estáticos del diseño', () => {
    render(<AboutPage />)
    const numbers = screen.getByRole('region', { name: 'gusblog in numbers' })
    const expected: Array<[string, string]> = [
      ['2,400', 'writers'],
      ['18k', 'weekly readers'],
      ['1', 'good story every Sunday'],
    ]
    for (const [value, label] of expected) {
      expect(within(numbers).getByText(value)).toHaveClass(
        'font-heading', 'text-[44px]', 'text-accent-primary'
      )
      expect(within(numbers).getByText(label)).toHaveClass('font-caption', 'text-text-muted')
    }
  })

  it('CTA: Start writing (primary -> /write) y Read stories (secondary -> /)', () => {
    render(<AboutPage />)
    const cta = screen.getByRole('region', { name: 'Pull up a chair' })
    expect(
      within(cta).getByRole('heading', { level: 2, name: 'Pull up a chair' })
    ).toBeInTheDocument()

    const startWriting = within(cta).getByRole('link', { name: 'Start writing' })
    expect(startWriting).toHaveAttribute('href', '/write')
    expect(startWriting).toHaveClass('bg-accent-primary')

    const readStories = within(cta).getByRole('link', { name: 'Read stories' })
    expect(readStories).toHaveAttribute('href', '/')
    expect(readStories).toHaveClass('bg-surface-card')
  })

  it('generateMetadata usa el título y la intro de la página', () => {
    expect(generateMetadata()).toEqual({
      title: 'About — gusblog',
      description: PAGE_INTRO,
    })
  })
})
