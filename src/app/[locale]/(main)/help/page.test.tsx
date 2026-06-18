import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import HelpPage, { generateMetadata } from './page'

const PAGE_INTRO =
  'Una guía breve para moverte por gusblog. Casi todo funciona como esperarías; el resto se explica aquí abajo.'

describe('Help (/help)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro', () => {
    renderWithIntl(<HelpPage />)
    expect(screen.getByText('AYUDA')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', { level: 1, name: 'Cómo funciona gusblog' })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('monta su <main id="main"> enfocable (el layout aporta nav+footer)', () => {
    renderWithIntl(<HelpPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('lista las preguntas frecuentes como artículos con su pregunta y respuesta', () => {
    renderWithIntl(<HelpPage />)
    const faq = screen.getByRole('region', { name: 'Preguntas frecuentes' })
    const cards = within(faq).getAllByRole('article')
    expect(cards.length).toBeGreaterThanOrEqual(5)
    expect(
      within(faq).getByRole('heading', { level: 2, name: '¿Cómo leo una historia?' })
    ).toHaveClass('font-heading')
    expect(
      within(faq).getByRole('heading', { level: 2, name: '¿Cómo escribo y publico?' })
    ).toBeInTheDocument()
  })

  it('generateMetadata usa el título y la intro de la página + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Cómo funciona gusblog')
    expect(meta.description).toBe(PAGE_INTRO)
    expect(meta.alternates?.languages).toEqual({ es: '/es/help', en: '/en/help' })
  })
})
