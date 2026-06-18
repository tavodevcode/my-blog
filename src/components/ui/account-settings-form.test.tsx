import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PasswordFormState } from '@/lib/actions/settings'
import { renderWithIntl } from '@/test/render-intl'
import { AccountSettingsForm } from './account-settings-form'

const { changePasswordMock } = vi.hoisted(() => ({
  changePasswordMock: vi.fn<(prev: PasswordFormState, formData: FormData) => Promise<PasswordFormState>>(),
}))

vi.mock('@/lib/actions/settings', () => ({
  changePassword: changePasswordMock,
}))

describe('AccountSettingsForm', () => {
  beforeEach(() => {
    changePasswordMock.mockReset()
  })

  it('expone los dos campos de password con labels visibles y sin error inicial', () => {
    renderWithIntl(<AccountSettingsForm />)

    expect(screen.getByRole('heading', { level: 2, name: 'Cuenta' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nueva contraseña')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Confirma la nueva contraseña')).toHaveAttribute('type', 'password')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('envía password y repeat a la action', async () => {
    changePasswordMock.mockResolvedValue({ error: null, updatedAt: '2026-06-12T10:00:00Z' })
    const user = userEvent.setup()
    renderWithIntl(<AccountSettingsForm />)

    await user.type(screen.getByLabelText('Nueva contraseña'), 'nueva-password-9')
    await user.type(screen.getByLabelText('Confirma la nueva contraseña'), 'nueva-password-9')
    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }))

    await screen.findByRole('status')
    const formData = changePasswordMock.mock.calls[0]?.[1]
    expect(formData?.get('password')).toBe('nueva-password-9')
    expect(formData?.get('repeat')).toBe('nueva-password-9')
  })

  it('muestra el error de la action inline con role alert', async () => {
    changePasswordMock.mockResolvedValue({
      error: 'Esas contraseñas no coinciden: escribe la misma dos veces.',
      updatedAt: null,
    })
    const user = userEvent.setup()
    renderWithIntl(<AccountSettingsForm />)

    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/no coinciden/)
  })

  it('en éxito muestra la confirmación honesta inline', async () => {
    changePasswordMock.mockResolvedValue({ error: null, updatedAt: '2026-06-12T10:00:00Z' })
    const user = userEvent.setup()
    renderWithIntl(<AccountSettingsForm />)

    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }))
    expect(await screen.findByRole('status'))
      .toHaveTextContent('Contraseña actualizada: úsala la próxima vez que inicies sesión.')
  })
})
