import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProfileFormState } from '@/lib/actions/settings'
import type { SettingsProfile } from '@/lib/queries/get-settings-profile'
import { ProfileSettingsForm } from './profile-settings-form'

const { updateProfileMock } = vi.hoisted(() => ({
  updateProfileMock: vi.fn<(prev: ProfileFormState, formData: FormData) => Promise<ProfileFormState>>(),
}))

vi.mock('@/lib/actions/settings', () => ({
  updateProfile: updateProfileMock,
}))

const PROFILE: SettingsProfile = {
  id: '00000000-0000-4000-a000-000000000001',
  username: 'june-okafor',
  name: 'June Okafor',
  bio: 'Editor by day, eraser by night.',
  avatar_url: '/images/generated-1781129325239.png',
  email: 'june@example.com',
}

const AVATAR_OPTIONS = [
  '/images/generated-1781129325239.png',
  '/images/generated-1781129667390.png',
]

function renderForm (profile: SettingsProfile = PROFILE) {
  return render(<ProfileSettingsForm profile={profile} avatarOptions={AVATAR_OPTIONS} />)
}

describe('ProfileSettingsForm', () => {
  beforeEach(() => {
    updateProfileMock.mockReset()
  })

  it('precarga los valores actuales del perfil en los campos', () => {
    renderForm()

    expect(screen.getByRole('heading', { level: 2, name: 'Public profile' })).toBeInTheDocument()
    expect(screen.getByLabelText('Display name')).toHaveValue('June Okafor')
    expect(screen.getByLabelText('Username')).toHaveValue('june-okafor')
    expect(screen.getByLabelText('Bio')).toHaveValue('Editor by day, eraser by night.')
    expect(screen.getByRole('img', { name: 'June Okafor' })).toBeInTheDocument()
  })

  it('EMAIL es read-only honesto: disabled, con el valor real y el porqué', () => {
    renderForm()

    const email = screen.getByLabelText('Email')
    expect(email).toBeDisabled()
    expect(email).toHaveValue('june@example.com')
    expect(email).toHaveAccessibleDescription(/can’t be edited here yet/)
  })

  it('envía a la action los campos editados, incluido el avatar elegido', async () => {
    updateProfileMock.mockResolvedValue({ error: null, fieldErrors: {}, savedAt: '2026-06-12T10:00:00Z' })
    const user = userEvent.setup()
    renderForm()

    await user.clear(screen.getByLabelText('Display name'))
    await user.type(screen.getByLabelText('Display name'), 'June O. Settler')
    await user.clear(screen.getByLabelText('Bio'))
    await user.type(screen.getByLabelText('Bio'), 'Nueva bio.')
    await user.click(screen.getByRole('button', { name: 'Change photo' }))
    await user.click(screen.getByRole('button', { name: 'Use portrait generated-1781129667390.png' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await screen.findByRole('status')
    const formData = updateProfileMock.mock.calls[0]?.[1]
    expect(formData?.get('name')).toBe('June O. Settler')
    expect(formData?.get('username')).toBe('june-okafor')
    expect(formData?.get('bio')).toBe('Nueva bio.')
    expect(formData?.get('avatar')).toBe('/images/generated-1781129667390.png')
  })

  it('tras guardar muestra el "Last saved" real (no el fake del frame)', async () => {
    updateProfileMock.mockResolvedValue({ error: null, fieldErrors: {}, savedAt: '2026-06-12T10:00:00Z' })
    const user = userEvent.setup()
    renderForm()

    expect(screen.queryByText(/Last saved/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Last saved just now')
  })

  it('el error de username duplicado se muestra inline sin perder lo tecleado', async () => {
    updateProfileMock.mockResolvedValue({
      error: null,
      fieldErrors: { username: 'That username is already taken.' },
      savedAt: null,
    })
    const user = userEvent.setup()
    renderForm()

    const usernameInput = screen.getByLabelText('Username')
    await user.clear(usernameInput)
    await user.type(usernameInput, 'mayalinde')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('That username is already taken.')
    // Controlado: el valor tecleado sobrevive al reset post-action de React 19.
    expect(usernameInput).toHaveValue('mayalinde')
    expect(screen.queryByText(/Last saved/)).toBeNull()
  })

  it('el error general de la action se muestra como pill con role alert', async () => {
    updateProfileMock.mockResolvedValue({
      error: 'We couldn\'t save your profile right now. Try again in a moment.',
      fieldErrors: {},
      savedAt: null,
    })
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't save your profile/)
  })
})
