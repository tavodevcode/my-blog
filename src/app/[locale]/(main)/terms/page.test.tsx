import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TermsPage, { generateMetadata } from './page'

const PAGE_INTRO =
  'The short version: be kind, write honestly, and keep what you publish yours. The longer version is below.'

describe('Terms (/terms)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro', () => {
    render(<TermsPage />)
    expect(screen.getByText('TERMS OF SERVICE')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', { level: 1, name: 'Our quiet terms' })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('monta su <main id="main"> enfocable (el layout aporta nav+footer)', () => {
    render(<TermsPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('estructura los términos en secciones con sus encabezados', () => {
    render(<TermsPage />)
    const terms = screen.getByRole('region', { name: 'Terms of service' })
    for (const heading of ['Using gusblog', 'Your content', 'Being a good neighbour', 'What we provide']) {
      expect(
        within(terms).getByRole('heading', { level: 2, name: heading })
      ).toHaveClass('font-heading')
    }
  })

  it('generateMetadata usa el título y la intro de la página', () => {
    expect(generateMetadata()).toEqual({
      title: 'Terms — gusblog',
      description: PAGE_INTRO,
    })
  })
})
