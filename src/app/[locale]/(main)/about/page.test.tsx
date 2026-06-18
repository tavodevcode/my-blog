import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import AboutPage, { generateMetadata } from './page'

// Página estática (frame m30S7a): se verifica el copy del diseño localizado al
// español (locale por defecto), incluidos los números de marketing (precedente
// trust line f6). El caso "About activo en el nav en /about" vive en
// top-nav.test.tsx (it.each).

const PAGE_INTRO =
  'gusblog es una pequeña editorial disfrazada de página web. Sin feeds infinitos, sin métricas que griten. Solo quienes escriben tomándose su tiempo, y quienes leen y lo agradecen.'

describe('About (/about)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro del diseño', () => {
    renderWithIntl(<AboutPage />)
    expect(screen.getByText('ACERCA DE GUSBLOG')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', {
      level: 1, name: 'Un rincón tranquilo de internet',
    })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('la About Plate es decorativa: aria-hidden, rotada, con crayon y la ilustración', () => {
    const { container } = renderWithIntl(<AboutPage />)
    const plate = container.querySelector('div[aria-hidden="true"].rotate-\\[1\\.5deg\\]')
    expect(plate).not.toBeNull()
    expect(plate).toHaveClass('rounded-xl', 'border-crayon', 'shadow-crayon')
    const illustration = plate?.querySelector('img')
    expect(illustration?.getAttribute('src')).toContain('generated-1781142970070')
    expect(illustration).toHaveAttribute('alt', '')
  })

  it('Values: 3 cards con los títulos y descripciones del diseño', () => {
    renderWithIntl(<AboutPage />)
    const values = screen.getByRole('region', { name: 'Nuestras reglas tranquilas' })
    expect(
      within(values).getByRole('heading', { level: 2, name: 'Nuestras reglas tranquilas' })
    ).toBeInTheDocument()

    const cards = within(values).getAllByRole('article')
    expect(cards).toHaveLength(3)

    const expected: Array<[string, string]> = [
      ['Sé amable', 'Los comentarios son cartas, no megáfonos. Editamos con calidez y leemos dos veces antes de responder.'],
      ['Escribe con honestidad', 'Sin trucos de crecimiento, sin estrategias de contenido. Escribe eso que te gustaría encontrar.'],
      ['Sin ruido', 'Un boletín a la semana. Sin pop-ups, sin autoplay, sin nada que parpadee.'],
    ]
    expected.forEach(([title, description], index) => {
      const card = cards[index]
      expect(within(card).getByRole('heading', { level: 3, name: title })).toHaveClass('font-heading')
      expect(within(card).getByText(description)).toBeInTheDocument()
    })
  })

  it('cada Value Card lleva su Value Mark: crayon circle accent-secondary con icono', () => {
    renderWithIntl(<AboutPage />)
    const cards = within(screen.getByRole('region', { name: 'Nuestras reglas tranquilas' }))
      .getAllByRole('article')
    for (const card of cards) {
      const circle = card.querySelector('svg[viewBox="0 0 32 32"] path')
      expect(circle).toHaveClass('fill-accent-secondary', 'stroke-crayon')
    }
  })

  it('Numbers row: los 3 números de marketing estáticos del diseño', () => {
    renderWithIntl(<AboutPage />)
    const numbers = screen.getByRole('region', { name: 'gusblog en cifras' })
    const expected: Array<[string, string]> = [
      ['2.400', 'personas que escriben'],
      ['18 mil', 'lectores semanales'],
      ['1', 'buena historia cada domingo'],
    ]
    for (const [value, label] of expected) {
      expect(within(numbers).getByText(value)).toHaveClass(
        'font-heading', 'text-[44px]', 'text-accent-text'
      )
      expect(within(numbers).getByText(label)).toHaveClass('font-caption', 'text-text-muted')
    }
  })

  it('CTA: Empezar a escribir (primary -> /write) y Leer historias (secondary -> /)', () => {
    renderWithIntl(<AboutPage />)
    const cta = screen.getByRole('region', { name: 'Acércate una silla' })
    expect(
      within(cta).getByRole('heading', { level: 2, name: 'Acércate una silla' })
    ).toBeInTheDocument()

    const startWriting = within(cta).getByRole('link', { name: 'Empezar a escribir' })
    expect(startWriting).toHaveAttribute('href', '/write')
    expect(startWriting).toHaveClass('bg-accent-primary')

    const readStories = within(cta).getByRole('link', { name: 'Leer historias' })
    expect(readStories).toHaveAttribute('href', '/')
    expect(readStories).toHaveClass('bg-surface-card')
  })

  it('generateMetadata usa el título y la intro de la página + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Un rincón tranquilo de internet')
    expect(meta.description).toBe(PAGE_INTRO)
    expect(meta.alternates?.languages).toEqual({ es: '/es/about', en: '/en/about' })
  })
})
