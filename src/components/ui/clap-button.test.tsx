import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clapPost } from '@/lib/actions/engagement'
import { renderWithIntl } from '@/test/render-intl'
import { ClapButton } from './clap-button'

// La action se mockea: el comportamiento real contra la DB (incremento,
// tope 50, RLS) lo cubren los tests de integración de engagement-core.
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))

const clapPostMock = vi.mocked(clapPost)

describe('ClapButton', () => {
  beforeEach(() => {
    clapPostMock.mockReset()
  })

  it('sin clap propio: aria-pressed=false, color text-secondary y contador visible', () => {
    renderWithIntl(<ClapButton postId='post-1' totalClaps={17} userClaps={0} />)
    const button = screen.getByRole('button', { name: 'Aplaude esta historia (17 aplausos, 0 tuyos)' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button).toHaveClass('text-text-secondary')
    expect(screen.getByText('17')).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
  })

  it('con claps propios: aria-pressed=true y accent-text (token accesible, ≥3:1)', () => {
    renderWithIntl(<ClapButton postId='post-1' totalClaps={20} userClaps={3} />)
    const button = screen.getByRole('button', { name: 'Aplaude esta historia (20 aplausos, 3 tuyos)' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    // El color es el único diferenciador del estado clapped → debe cumplir
    // WCAG 1.4.11 (≥3:1). accent-text pasa; accent-primary (2.20:1) no.
    expect(button).toHaveClass('text-accent-text')
    expect(button).not.toHaveClass('text-accent-primary')
  })

  it('al clickar llama a clapPost y refleja los totales reales que devuelve', async () => {
    clapPostMock.mockResolvedValue({ ok: true, totalClaps: 18, userClaps: 1 })
    const user = userEvent.setup()
    renderWithIntl(<ClapButton postId='post-1' totalClaps={17} userClaps={0} />)

    await user.click(screen.getByRole('button'))

    expect(clapPostMock).toHaveBeenCalledWith('post-1')
    const button = await screen.findByRole('button', { name: 'Aplaude esta historia (18 aplausos, 1 tuyos)' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('18')).toBeInTheDocument()
  })

  it('si la action falla muestra el error como alert y no toca el contador', async () => {
    clapPostMock.mockResolvedValue({ ok: false, error: 'We couldn\'t send your clap right now. Try again in a moment.' })
    const user = userEvent.setup()
    renderWithIntl(<ClapButton postId='post-1' totalClaps={17} userClaps={0} />)

    await user.click(screen.getByRole('button'))

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't send your clap/)
    expect(screen.getByText('17')).toBeInTheDocument()
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  })
})
