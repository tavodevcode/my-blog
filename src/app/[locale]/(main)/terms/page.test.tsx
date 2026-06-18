import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import TermsPage, { generateMetadata } from './page'

const PAGE_INTRO =
  'La versión corta: sé amable, escribe con honestidad y conserva lo que publiques como tuyo. La versión larga está más abajo.'

describe('Terms (/terms)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro', () => {
    renderWithIntl(<TermsPage />)
    expect(screen.getByText('TÉRMINOS DEL SERVICIO')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', { level: 1, name: 'Nuestras reglas tranquilas' })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('monta su <main id="main"> enfocable (el layout aporta nav+footer)', () => {
    renderWithIntl(<TermsPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('estructura los términos en secciones con sus encabezados', () => {
    renderWithIntl(<TermsPage />)
    const terms = screen.getByRole('region', { name: 'Términos del servicio' })
    for (const heading of ['Usar gusblog', 'Tu contenido', 'Ser buen vecino', 'Qué ofrecemos']) {
      expect(
        within(terms).getByRole('heading', { level: 2, name: heading })
      ).toHaveClass('font-heading')
    }
  })

  it('generateMetadata usa el título y la intro de la página + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Nuestras reglas tranquilas')
    expect(meta.description).toBe(PAGE_INTRO)
    expect(meta.alternates?.languages).toEqual({ es: '/es/terms', en: '/en/terms' })
  })
})
