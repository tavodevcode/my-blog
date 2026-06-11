import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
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
    render(<SignUpForm />)
    expect(screen.getByLabelText('Name')).toHaveAttribute('name', 'name')
    expect(screen.getByLabelText('Email')).toHaveAttribute('name', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('name', 'password')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('incluye el eye toggle en el campo password', async () => {
    const user = userEvent.setup()
    render(<SignUpForm />)
    const input = screen.getByLabelText('Password')
    const toggle = screen.getByRole('button', { name: 'Show password' })

    expect(input).toHaveAttribute('type', 'password')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
  })

  it('muestra el error de la action inline con role alert', async () => {
    signUpMock.mockResolvedValue({ error: 'Your password needs at least 8 characters.' })
    const user = userEvent.setup()
    render(<SignUpForm />)

    await user.type(screen.getByLabelText('Name'), 'Maya')
    await user.type(screen.getByLabelText('Email'), 'maya@example.com')
    await user.type(screen.getByLabelText('Password'), 'corta-pero-valida-para-el-submit')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Your password needs at least 8 characters.')
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')

    const formData = signUpMock.mock.calls[0]?.[1]
    expect(formData?.get('name')).toBe('Maya')
  })
})
