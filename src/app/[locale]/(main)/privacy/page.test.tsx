import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import PrivacyPage, { generateMetadata } from './page'

const PAGE_INTRO =
  'Mantenemos gusblog tranquilo, y eso incluye cómo tratamos tus datos. Esta página explica qué recopilamos, por qué, y las opciones que tienes.'

describe('Privacy (/privacy)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro', () => {
    renderWithIntl(<PrivacyPage />)
    expect(screen.getByText('POLÍTICA DE PRIVACIDAD')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', { level: 1, name: 'Tus datos, en silencio' })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('monta su <main id="main"> enfocable (el layout aporta nav+footer)', () => {
    renderWithIntl(<PrivacyPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('estructura la política en secciones con sus encabezados', () => {
    renderWithIntl(<PrivacyPage />)
    const policy = screen.getByRole('region', { name: 'Política de privacidad' })
    for (const heading of ['Qué recopilamos', 'Cómo la usamos', 'Qué compartimos', 'Tus opciones']) {
      expect(
        within(policy).getByRole('heading', { level: 2, name: heading })
      ).toHaveClass('font-heading')
    }
  })

  it('generateMetadata usa el título y la intro de la página + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Tus datos, en silencio')
    expect(meta.description).toBe(PAGE_INTRO)
    expect(meta.alternates?.languages).toEqual({ es: '/es/privacy', en: '/en/privacy' })
  })
})
