import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { RecoveryLinkExpired } from './recovery-link-expired'

describe('RecoveryLinkExpired', () => {
  it('explica honestamente que el link expiró o ya se usó', () => {
    renderWithIntl(<RecoveryLinkExpired />)
    expect(
      screen.getByText(/Este enlace de restablecimiento caducó o ya se usó/)
    ).toHaveClass('font-body', 'text-text-secondary')
  })

  it('el CTA Request a new link navega a /reset-password con el crayon button', () => {
    renderWithIntl(<RecoveryLinkExpired />)
    const cta = screen.getByRole('link', { name: 'Pedir un enlace nuevo' })
    expect(cta).toHaveAttribute('href', '/reset-password')
    expect(cta).toHaveClass('bg-accent-primary')
  })
})
