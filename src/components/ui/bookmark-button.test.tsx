import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toggleBookmark } from '@/lib/actions/engagement'
import { BookmarkButton } from './bookmark-button'

// La action se mockea: la persistencia real y la RLS las cubren los tests
// de integración de engagement-core.
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))

const toggleBookmarkMock = vi.mocked(toggleBookmark)

describe('BookmarkButton', () => {
  beforeEach(() => {
    toggleBookmarkMock.mockReset()
  })

  it('sin guardar: aria-pressed=false, text-secondary, icono 20px sin fill (byline)', () => {
    const { container } = render(<BookmarkButton postId='post-1' bookmarked={false} />)
    const button = screen.getByRole('button', { name: 'Bookmark this story' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button).toHaveClass('text-text-secondary')
    const icon = container.querySelector('svg')
    expect(icon).toHaveClass('h-5', 'w-5')
    expect(icon).not.toHaveClass('fill-current')
  })

  it('guardado: aria-pressed=true, accent-primary y fill del icono', () => {
    const { container } = render(<BookmarkButton postId='post-1' bookmarked />)
    const button = screen.getByRole('button', { name: 'Bookmark this story' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveClass('text-accent-primary')
    expect(container.querySelector('svg')).toHaveClass('fill-current')
  })

  it('size=card usa el icono discreto de 18px y acepta label contextual', () => {
    const { container } = render(
      <BookmarkButton postId='post-1' bookmarked={false} size='card' label='Bookmark Esquinas' />
    )
    expect(screen.getByRole('button', { name: 'Bookmark Esquinas' })).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveClass('h-[18px]', 'w-[18px]')
  })

  it('el toggle llama a toggleBookmark y refleja el estado persistido', async () => {
    toggleBookmarkMock.mockResolvedValue({ ok: true, bookmarked: true })
    const user = userEvent.setup()
    render(<BookmarkButton postId='post-1' bookmarked={false} />)

    await user.click(screen.getByRole('button'))

    expect(toggleBookmarkMock).toHaveBeenCalledWith('post-1')
    expect(await screen.findByRole('button', { name: 'Bookmark this story' }))
      .toHaveAttribute('aria-pressed', 'true')

    toggleBookmarkMock.mockResolvedValue({ ok: true, bookmarked: false })
    await user.click(screen.getByRole('button'))
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  })

  it('si la action falla muestra el error como alert y mantiene el estado', async () => {
    toggleBookmarkMock.mockResolvedValue({ ok: false, error: 'We couldn\'t update your bookmark right now. Try again in a moment.' })
    const user = userEvent.setup()
    render(<BookmarkButton postId='post-1' bookmarked={false} />)

    await user.click(screen.getByRole('button'))

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't update your bookmark/)
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  })
})
