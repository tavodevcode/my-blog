import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { SignInForm } from './signin-form'

const { signInMock } = vi.hoisted(() => ({
  signInMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  signIn: signInMock,
}))

async function fillAndSubmit () {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'maya@example.com')
  await user.type(screen.getByLabelText('Password'), 'una-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  return user
}

describe('SignInForm', () => {
  beforeEach(() => {
    signInMock.mockReset()
  })

  it('expone email y password con labels accesibles y sin error inicial', () => {
    render(<SignInForm />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('name', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('name', 'password')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('el eye toggle muestra y oculta la password con aria-pressed', async () => {
    const user = userEvent.setup()
    render(<SignInForm />)
    const input = screen.getByLabelText('Password')
    const toggle = screen.getByRole('button', { name: 'Show password' })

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
    signInMock.mockResolvedValue({ error: 'That email and password don\'t match our records. Check them and try again.' })
    render(<SignInForm />)

    await fillAndSubmit()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/don't match our records/)
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')
  })

  it('envía a la action el email y la password introducidos', async () => {
    signInMock.mockResolvedValue({ error: 'cualquier error para no redirigir' })
    render(<SignInForm />)

    await fillAndSubmit()
    await screen.findByRole('alert')

    const formData = signInMock.mock.calls[0]?.[1]
    expect(formData?.get('email')).toBe('maya@example.com')
    expect(formData?.get('password')).toBe('una-password')
  })
})
