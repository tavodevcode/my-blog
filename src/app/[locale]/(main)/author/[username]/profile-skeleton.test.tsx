import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthorProfileSkeleton } from './profile-skeleton'

describe('AuthorProfileSkeleton — fallback de Suspense del perfil', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    render(<AuthorProfileSkeleton />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading author profile…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('replica la geometría del perfil: avatar 116 redondo y stories en 2 columnas', () => {
    render(<AuthorProfileSkeleton />)
    const shapes = screen.getAllByTestId('skeleton')
    expect(shapes[0]).toHaveClass('h-[116px]', 'w-[116px]', 'rounded-full')
    const cards = screen.getAllByTestId('post-card-skeleton')
    expect(cards).toHaveLength(4)
    expect(cards[0].parentElement).toHaveClass('grid-cols-2')
  })
})
