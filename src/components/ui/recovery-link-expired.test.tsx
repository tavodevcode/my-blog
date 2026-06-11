import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RecoveryLinkExpired } from './recovery-link-expired'

describe('RecoveryLinkExpired', () => {
  it('explica honestamente que el link expiró o ya se usó', () => {
    render(<RecoveryLinkExpired />)
    expect(
      screen.getByText(/This reset link has expired or was already used/)
    ).toHaveClass('font-body', 'text-text-secondary')
  })

  it('el CTA Request a new link navega a /reset-password con el crayon button', () => {
    render(<RecoveryLinkExpired />)
    const cta = screen.getByRole('link', { name: 'Request a new link' })
    expect(cta).toHaveAttribute('href', '/reset-password')
    expect(cta).toHaveClass('bg-accent-primary')
  })
})
