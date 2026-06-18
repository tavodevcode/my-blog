import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { BackButton } from './back-button'

const { backMock } = vi.hoisted(() => ({ backMock: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: backMock }),
}))

describe('BackButton', () => {
  beforeEach(() => {
    backMock.mockClear()
  })

  it('es un botón accesible "Volver" con la flecha decorativa', () => {
    renderWithIntl(<BackButton />)
    const button = screen.getByRole('button', { name: 'Volver' })
    expect(button).toHaveClass('text-text-primary')
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('al pulsarlo navega atrás con el history del navegador', async () => {
    const user = userEvent.setup()
    renderWithIntl(<BackButton />)
    await user.click(screen.getByRole('button', { name: 'Volver' }))
    expect(backMock).toHaveBeenCalledTimes(1)
  })

  it('acepta label y className propios', () => {
    renderWithIntl(<BackButton label='Back to feed' className='md:hidden' />)
    expect(screen.getByRole('button', { name: 'Back to feed' })).toHaveClass('md:hidden')
  })
})
