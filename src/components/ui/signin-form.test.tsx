import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { renderWithIntl } from '@/test/render-intl'
import { SignInForm } from './signin-form'

const { signInMock } = vi.hoisted(() => ({
  signInMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  signIn: signInMock,
}))

async function fillAndSubmit () {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Correo'), 'maya@example.com')
  await user.type(screen.getByLabelText('Contraseña'), 'una-password')
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
  return user
}

describe('SignInForm', () => {
  beforeEach(() => {
    signInMock.mockReset()
  })

  it('expone email y password con labels accesibles y sin error inicial', () => {
    renderWithIntl(<SignInForm />)
    expect(screen.getByLabelText('Correo')).toHaveAttribute('name', 'email')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('name', 'password')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('el eye toggle muestra y oculta la password con aria-pressed', async () => {
    const user = userEvent.setup()
    renderWithIntl(<SignInForm />)
    const input = screen.getByLabelText('Contraseña')
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })

    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
  })

  it('muestra el error de la action inline con role alert', async () => {
    signInMock.mockResolvedValue({ error: 'Ese correo y esa contraseña no coinciden con nuestros registros.' })
    renderWithIntl(<SignInForm />)

    await fillAndSubmit()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/no coinciden con nuestros registros/)
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')
  })

  it('envía a la action el email y la password introducidos', async () => {
    signInMock.mockResolvedValue({ error: 'cualquier error para no redirigir' })
    renderWithIntl(<SignInForm />)

    await fillAndSubmit()
    await screen.findByRole('alert')

    const formData = signInMock.mock.calls[0]?.[1]
    expect(formData?.get('email')).toBe('maya@example.com')
    expect(formData?.get('password')).toBe('una-password')
  })
})
