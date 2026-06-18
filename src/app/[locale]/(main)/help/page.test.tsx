import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import HelpPage, { generateMetadata } from './page'

const PAGE_INTRO =
  'A short guide to finding your way around gusblog. Most of it works the way you would hope; the rest is explained below.'

describe('Help (/help)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro', () => {
    render(<HelpPage />)
    expect(screen.getByText('HELP')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', { level: 1, name: 'How gusblog works' })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('monta su <main id="main"> enfocable (el layout aporta nav+footer)', () => {
    render(<HelpPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('lista las preguntas frecuentes como artículos con su pregunta y respuesta', () => {
    render(<HelpPage />)
    const faq = screen.getByRole('region', { name: 'Frequently asked questions' })
    const cards = within(faq).getAllByRole('article')
    expect(cards.length).toBeGreaterThanOrEqual(5)
    expect(
      within(faq).getByRole('heading', { level: 2, name: 'How do I read a story?' })
    ).toHaveClass('font-heading')
    expect(
      within(faq).getByRole('heading', { level: 2, name: 'How do I write and publish?' })
    ).toBeInTheDocument()
  })

  it('generateMetadata usa el título y la intro de la página', () => {
    expect(generateMetadata()).toEqual({
      title: 'Help — gusblog',
      description: PAGE_INTRO,
    })
  })
})
