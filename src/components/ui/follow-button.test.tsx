import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { followAuthorAction, unfollowAuthorAction } from '@/lib/actions/follow'
import { renderWithIntl } from '@/test/render-intl'
import { FollowButton } from './follow-button'

// Las actions se mockean: la persistencia real, la RLS y el rechazo del
// auto-follow las cubren los tests de integración de follow-core/follow.
vi.mock('@/lib/actions/follow', () => ({
  followAuthorAction: vi.fn(),
  unfollowAuthorAction: vi.fn(),
}))

const followMock = vi.mocked(followAuthorAction)
const unfollowMock = vi.mocked(unfollowAuthorAction)

function makeProps (overrides = {}) {
  return {
    authorId: 'author-1',
    authorUsername: 'mayalinde',
    authorName: 'Maya Linde',
    initialFollowing: false,
    ...overrides,
  }
}

describe('FollowButton', () => {
  beforeEach(() => {
    followMock.mockReset()
    unfollowMock.mockReset()
  })

  it('no seguido: muestra "Follow", primary (accent-primary) y aria-pressed=false', () => {
    renderWithIntl(<FollowButton {...makeProps()} />)
    const button = screen.getByRole('button', { name: 'Seguir a Maya Linde' })
    expect(button).toHaveTextContent('Seguir')
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button).toHaveClass('bg-accent-primary')
  })

  it('ya seguido: muestra "Following", secondary (surface-card) y aria-pressed=true', () => {
    renderWithIntl(<FollowButton {...makeProps({ initialFollowing: true })} />)
    const button = screen.getByRole('button', { name: 'Siguiendo a Maya Linde' })
    expect(button).toHaveTextContent('Siguiendo')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveClass('bg-surface-card')
  })

  it('al pulsar Follow llama a followAuthorAction y pasa a estado Following', async () => {
    followMock.mockResolvedValue({ ok: true, following: true })
    const user = userEvent.setup()
    renderWithIntl(<FollowButton {...makeProps()} />)

    await user.click(screen.getByRole('button', { name: 'Seguir a Maya Linde' }))

    expect(followMock).toHaveBeenCalledWith('author-1', 'mayalinde')
    const button = await screen.findByRole('button', { name: 'Siguiendo a Maya Linde' })
    expect(button).toHaveTextContent('Siguiendo')
    expect(button).toHaveAttribute('aria-pressed', 'true')
  })

  it('al pulsar Following llama a unfollowAuthorAction y vuelve a Follow', async () => {
    unfollowMock.mockResolvedValue({ ok: true, following: false })
    const user = userEvent.setup()
    renderWithIntl(<FollowButton {...makeProps({ initialFollowing: true })} />)

    await user.click(screen.getByRole('button', { name: 'Siguiendo a Maya Linde' }))

    expect(unfollowMock).toHaveBeenCalledWith('author-1', 'mayalinde')
    expect(await screen.findByRole('button', { name: 'Seguir a Maya Linde' }))
      .toHaveTextContent('Seguir')
    expect(followMock).not.toHaveBeenCalled()
  })

  it('si la action falla muestra el error como alert y mantiene el estado', async () => {
    followMock.mockResolvedValue({
      ok: false,
      error: 'We couldn\'t follow this author right now. Try again in a moment.',
    })
    const user = userEvent.setup()
    renderWithIntl(<FollowButton {...makeProps()} />)

    await user.click(screen.getByRole('button'))

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't follow this author/)
    expect(screen.getByRole('button', { name: 'Seguir a Maya Linde' })).toHaveTextContent('Seguir')
  })
})
