import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SettingsMenu } from './settings-menu'

vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

describe('SettingsMenu', () => {
  it('Profile y Account son links reales por ?section=, con el activo marcado', () => {
    render(<SettingsMenu active='profile' />)

    const profile = screen.getByRole('link', { name: 'Profile' })
    const account = screen.getByRole('link', { name: 'Account' })
    expect(profile).toHaveAttribute('href', '/settings')
    expect(account).toHaveAttribute('href', '/settings?section=account')
    expect(profile).toHaveAttribute('aria-current', 'page')
    expect(profile).toHaveClass('bg-accent-secondary')
    expect(account).not.toHaveAttribute('aria-current')
  })

  it('con Account activo el estado se mueve de Profile a Account', () => {
    render(<SettingsMenu active='account' />)

    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current')
  })

  it('Notifications y Newsletter son presentacionales (sin link muerto)', () => {
    render(<SettingsMenu active='profile' />)

    expect(screen.getByText('Notifications')).toBeInTheDocument()
    expect(screen.getByText('Newsletter')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Notifications' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Newsletter' })).toBeNull()
  })

  it('Sign out es un submit real (Server Action de la f8), no un link', () => {
    render(<SettingsMenu active='profile' />)

    const signOutButton = screen.getByRole('button', { name: 'Sign out' })
    expect(signOutButton).toHaveAttribute('type', 'submit')
    expect(signOutButton.closest('form')).not.toBeNull()
  })
})
