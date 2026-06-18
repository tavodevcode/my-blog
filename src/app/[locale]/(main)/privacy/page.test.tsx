import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PrivacyPage, { generateMetadata } from './page'

const PAGE_INTRO =
  'We keep gusblog quiet, and that includes how we treat your data. This page explains what we collect, why, and the choices you have.'

describe('Privacy (/privacy)', () => {
  it('renderiza el hero: kicker, h1 Playfair y la intro', () => {
    render(<PrivacyPage />)
    expect(screen.getByText('PRIVACY POLICY')).toHaveClass('font-caption')
    const title = screen.getByRole('heading', { level: 1, name: 'Your data, kept quiet' })
    expect(title).toHaveClass('font-heading', 'text-[50px]', 'font-bold')
    expect(screen.getByText(PAGE_INTRO)).toHaveClass('text-text-secondary')
  })

  it('monta su <main id="main"> enfocable (el layout aporta nav+footer)', () => {
    render(<PrivacyPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('estructura la política en secciones con sus encabezados', () => {
    render(<PrivacyPage />)
    const policy = screen.getByRole('region', { name: 'Privacy policy' })
    for (const heading of ['What we collect', 'How we use it', 'What we share', 'Your choices']) {
      expect(
        within(policy).getByRole('heading', { level: 2, name: heading })
      ).toHaveClass('font-heading')
    }
  })

  it('generateMetadata usa el título y la intro de la página', () => {
    expect(generateMetadata()).toEqual({
      title: 'Privacy — gusblog',
      description: PAGE_INTRO,
    })
  })
})
