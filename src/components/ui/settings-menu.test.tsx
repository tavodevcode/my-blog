import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { SettingsMenu } from './settings-menu'

vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

describe('SettingsMenu', () => {
  it('Profile y Account son links reales por ?section=, con el activo marcado', () => {
    renderWithIntl(<SettingsMenu active='profile' />)

    const profile = screen.getByRole('link', { name: 'Perfil' })
    const account = screen.getByRole('link', { name: 'Cuenta' })
    expect(profile).toHaveAttribute('href', '/settings')
    expect(account).toHaveAttribute('href', '/settings?section=account')
    expect(profile).toHaveAttribute('aria-current', 'page')
    expect(profile).toHaveClass('bg-accent-secondary')
    expect(account).not.toHaveAttribute('aria-current')
  })

  it('con Account activo el estado se mueve de Profile a Account', () => {
    renderWithIntl(<SettingsMenu active='account' />)

    expect(screen.getByRole('link', { name: 'Cuenta' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Perfil' })).not.toHaveAttribute('aria-current')
  })

  it('Notifications y Newsletter son presentacionales (sin link muerto)', () => {
    renderWithIntl(<SettingsMenu active='profile' />)

    expect(screen.getByText('Notificaciones')).toBeInTheDocument()
    expect(screen.getByText('Boletín')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Notificaciones' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Boletín' })).toBeNull()
  })

  it('Sign out es un submit real (Server Action de la f8), no un link', () => {
    renderWithIntl(<SettingsMenu active='profile' />)

    const signOutButton = screen.getByRole('button', { name: 'Cerrar sesión' })
    expect(signOutButton).toHaveAttribute('type', 'submit')
    expect(signOutButton.closest('form')).not.toBeNull()
  })
})
