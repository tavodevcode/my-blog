import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { NewPasswordForm } from './new-password-form'

const { updatePasswordMock } = vi.hoisted(() => ({
  updatePasswordMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  updatePassword: updatePasswordMock,
}))

async function fillAndSubmit (password: string, repeat: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('New password'), password)
  await user.type(screen.getByLabelText('Repeat new password'), repeat)
  await user.click(screen.getByRole('button', { name: 'Save new password' }))
  return user
}

describe('NewPasswordForm', () => {
  beforeEach(() => {
    updatePasswordMock.mockReset()
  })

  it('expone los campos New password y Repeat new password con names password/repeat', () => {
    render(<NewPasswordForm />)
    const password = screen.getByLabelText('New password')
    const repeat = screen.getByLabelText('Repeat new password')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('name', 'password')
    expect(repeat).toHaveAttribute('type', 'password')
    expect(repeat).toHaveAttribute('name', 'repeat')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('muestra la hint row del diseño: At least 8 characters…', () => {
    render(<NewPasswordForm />)
    expect(
      screen.getByText('At least 8 characters, and different from the last one')
    ).toHaveClass('font-caption', 'text-text-muted')
  })

  it('el campo Repeat usa el icono lock-keyhole (r4RbTx) en vez de lock', () => {
    render(<NewPasswordForm />)
    const repeat = screen.getByLabelText('Repeat new password')
    const field = repeat.closest('div')
    expect(field?.querySelector('svg.lucide-lock-keyhole')).not.toBeNull()
  })

  it('envía a la action la password y su repetición', async () => {
    updatePasswordMock.mockResolvedValue({ error: 'cualquier error para no redirigir' })
    render(<NewPasswordForm />)

    await fillAndSubmit('nueva-password-9', 'nueva-password-9')
    await screen.findByRole('alert')

    const formData = updatePasswordMock.mock.calls[0]?.[1]
    expect(formData?.get('password')).toBe('nueva-password-9')
    expect(formData?.get('repeat')).toBe('nueva-password-9')
  })

  it('muestra el error de la action (p. ej. passwords distintas) con role alert', async () => {
    updatePasswordMock.mockResolvedValue({ error: 'Those passwords don\'t match — type the same one twice.' })
    render(<NewPasswordForm />)

    await fillAndSubmit('nueva-password-9', 'otra-distinta')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/don't match/)
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')
  })
})
