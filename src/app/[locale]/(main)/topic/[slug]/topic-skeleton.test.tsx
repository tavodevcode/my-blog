import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { TopicSkeleton } from './topic-skeleton'

describe('TopicSkeleton — fallback de Suspense del topic', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<TopicSkeleton />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando el tema…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('replica la geometría del topic: crest 92 radius-xl y stories en 3 columnas', () => {
    renderWithIntl(<TopicSkeleton />)
    const shapes = screen.getAllByTestId('skeleton')
    expect(shapes[0]).toHaveClass('h-[92px]', 'w-[92px]', 'rounded-xl')
    const cards = screen.getAllByTestId('post-card-skeleton')
    expect(cards).toHaveLength(6)
    expect(cards[0].parentElement).toHaveClass('grid-cols-3')
  })
})
