import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthFormState } from '@/lib/actions/auth'
import { ResendEmailForm } from './resend-email-form'

const { requestPasswordResetMock } = vi.hoisted(() => ({
  requestPasswordResetMock: vi.fn<(prev: AuthFormState, formData: FormData) => Promise<AuthFormState>>(),
}))

vi.mock('@/lib/actions/auth', () => ({
  requestPasswordReset: requestPasswordResetMock,
}))

describe('ResendEmailForm', () => {
  beforeEach(() => {
    requestPasswordResetMock.mockReset()
  })

  it('renderiza el botón Resend email de 145×42 sin error inicial', () => {
    render(<ResendEmailForm email='june@example.com' />)
    const button = screen.getByRole('button', { name: 'Resend email' })
    expect(button).toHaveClass('h-[42px]', 'w-[145px]')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('reenvía con el email del solicitante vía hidden input (acción real, no decorativa)', async () => {
    requestPasswordResetMock.mockResolvedValue({ error: 'cualquier error para no redirigir' })
    const user = userEvent.setup()
    render(<ResendEmailForm email='june@example.com' />)

    await user.click(screen.getByRole('button', { name: 'Resend email' }))
    await screen.findByRole('alert')

    const formData = requestPasswordResetMock.mock.calls[0]?.[1]
    expect(formData?.get('email')).toBe('june@example.com')
  })

  it('muestra el error de la action (p. ej. rate limit de envío) con role alert', async () => {
    requestPasswordResetMock.mockResolvedValue({ error: 'We just sent you an email — give it a minute before asking for another.' })
    const user = userEvent.setup()
    render(<ResendEmailForm email='june@example.com' />)

    await user.click(screen.getByRole('button', { name: 'Resend email' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/give it a minute/)
    expect(alert).toHaveClass('bg-accent-secondary', 'text-text-primary')
  })
})
