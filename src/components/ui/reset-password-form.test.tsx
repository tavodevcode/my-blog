import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { ResetPasswordForm } from './reset-password-form'

const { requestPasswordResetMock } = vi.hoisted(() => ({
  requestPasswordResetMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  requestPasswordReset: requestPasswordResetMock,
}))

describe('ResetPasswordForm', () => {
  beforeEach(() => {
    requestPasswordResetMock.mockReset()
  })

  it('expone el campo email con label accesible, submit Send reset link y sin error inicial', () => {
    render(<ResetPasswordForm />)
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('name', 'email')
    expect(email).toBeRequired()
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('envía a la action el email introducido', async () => {
    requestPasswordResetMock.mockResolvedValue({ error: 'cualquier error para no redirigir' })
    const user = userEvent.setup()
    render(<ResetPasswordForm />)

    await user.type(screen.getByLabelText('Email'), 'maya@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    await screen.findByRole('alert')

    const formData = requestPasswordResetMock.mock.calls[0]?.[1]
    expect(formData?.get('email')).toBe('maya@example.com')
  })

  it('muestra el error de la action inline con role alert y la pill sobria', async () => {
    requestPasswordResetMock.mockResolvedValue({ error: 'We just sent you an email — give it a minute before asking for another.' })
    const user = userEvent.setup()
    render(<ResetPasswordForm />)

    await user.type(screen.getByLabelText('Email'), 'maya@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/give it a minute/)
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')
  })
})
