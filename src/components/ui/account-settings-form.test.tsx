import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PasswordFormState } from '@/lib/actions/settings'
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
    render(<AccountSettingsForm />)

    expect(screen.getByRole('heading', { level: 2, name: 'Account' })).toBeInTheDocument()
    expect(screen.getByLabelText('New password')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Confirm new password')).toHaveAttribute('type', 'password')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('envía password y repeat a la action', async () => {
    changePasswordMock.mockResolvedValue({ error: null, updatedAt: '2026-06-12T10:00:00Z' })
    const user = userEvent.setup()
    render(<AccountSettingsForm />)

    await user.type(screen.getByLabelText('New password'), 'nueva-password-9')
    await user.type(screen.getByLabelText('Confirm new password'), 'nueva-password-9')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    await screen.findByRole('status')
    const formData = changePasswordMock.mock.calls[0]?.[1]
    expect(formData?.get('password')).toBe('nueva-password-9')
    expect(formData?.get('repeat')).toBe('nueva-password-9')
  })

  it('muestra el error de la action inline con role alert', async () => {
    changePasswordMock.mockResolvedValue({
      error: 'Those passwords don\'t match — type the same one twice.',
      updatedAt: null,
    })
    const user = userEvent.setup()
    render(<AccountSettingsForm />)

    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/don't match/)
  })

  it('en éxito muestra la confirmación honesta inline', async () => {
    changePasswordMock.mockResolvedValue({ error: null, updatedAt: '2026-06-12T10:00:00Z' })
    const user = userEvent.setup()
    render(<AccountSettingsForm />)

    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByRole('status'))
      .toHaveTextContent('Password updated — use it the next time you sign in.')
  })
})
