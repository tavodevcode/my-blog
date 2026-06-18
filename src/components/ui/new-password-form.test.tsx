import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { renderWithIntl } from '@/test/render-intl'
import { NewPasswordForm } from './new-password-form'

const { updatePasswordMock } = vi.hoisted(() => ({
  updatePasswordMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  updatePassword: updatePasswordMock,
}))

async function fillAndSubmit (password: string, repeat: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Nueva contraseña'), password)
  await user.type(screen.getByLabelText('Repite la nueva contraseña'), repeat)
  await user.click(screen.getByRole('button', { name: 'Guardar nueva contraseña' }))
  return user
}

describe('NewPasswordForm', () => {
  beforeEach(() => {
    updatePasswordMock.mockReset()
  })

  it('expone los campos New password y Repeat new password con names password/repeat', () => {
    renderWithIntl(<NewPasswordForm />)
    const password = screen.getByLabelText('Nueva contraseña')
    const repeat = screen.getByLabelText('Repite la nueva contraseña')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('name', 'password')
    expect(repeat).toHaveAttribute('type', 'password')
    expect(repeat).toHaveAttribute('name', 'repeat')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('muestra la hint row del diseño: At least 8 characters…', () => {
    renderWithIntl(<NewPasswordForm />)
    expect(
      screen.getByText('Al menos 8 caracteres, y distinta de la anterior')
    ).toHaveClass('font-caption', 'text-text-muted')
  })

  it('el campo Repeat usa el icono lock-keyhole (r4RbTx) en vez de lock', () => {
    renderWithIntl(<NewPasswordForm />)
    const repeat = screen.getByLabelText('Repite la nueva contraseña')
    const field = repeat.closest('div')
    expect(field?.querySelector('svg.lucide-lock-keyhole')).not.toBeNull()
  })

  it('envía a la action la password y su repetición', async () => {
    updatePasswordMock.mockResolvedValue({ error: 'cualquier error para no redirigir' })
    renderWithIntl(<NewPasswordForm />)

    await fillAndSubmit('nueva-password-9', 'nueva-password-9')
    await screen.findByRole('alert')

    const formData = updatePasswordMock.mock.calls[0]?.[1]
    expect(formData?.get('password')).toBe('nueva-password-9')
    expect(formData?.get('repeat')).toBe('nueva-password-9')
  })

  it('muestra el error de la action (p. ej. passwords distintas) con role alert', async () => {
    updatePasswordMock.mockResolvedValue({ error: 'Esas contraseñas no coinciden: escribe la misma dos veces.' })
    renderWithIntl(<NewPasswordForm />)

    await fillAndSubmit('nueva-password-9', 'otra-distinta')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/no coinciden/)
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')
  })
})
