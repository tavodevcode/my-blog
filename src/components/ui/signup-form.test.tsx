import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { renderWithIntl } from '@/test/render-intl'
import { SignUpForm } from './signup-form'

const { signUpMock } = vi.hoisted(() => ({
  signUpMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  signUp: signUpMock,
}))

describe('SignUpForm', () => {
  beforeEach(() => {
    signUpMock.mockReset()
  })

  it('expone name, email y password con labels accesibles y sin error inicial', () => {
    renderWithIntl(<SignUpForm />)
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('name', 'name')
    expect(screen.getByLabelText('Correo')).toHaveAttribute('name', 'email')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('name', 'password')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('incluye el eye toggle en el campo password', async () => {
    const user = userEvent.setup()
    renderWithIntl(<SignUpForm />)
    const input = screen.getByLabelText('Contraseña')
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })

    expect(input).toHaveAttribute('type', 'password')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
  })

  it('muestra el error de la action inline con role alert', async () => {
    signUpMock.mockResolvedValue({ error: 'Tu contraseña necesita al menos 8 caracteres.' })
    const user = userEvent.setup()
    renderWithIntl(<SignUpForm />)

    await user.type(screen.getByLabelText('Nombre'), 'Maya')
    await user.type(screen.getByLabelText('Correo'), 'maya@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'corta-pero-valida-para-el-submit')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Tu contraseña necesita al menos 8 caracteres.')
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')

    const formData = signUpMock.mock.calls[0]?.[1]
    expect(formData?.get('name')).toBe('Maya')
  })
})
