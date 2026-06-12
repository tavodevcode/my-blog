import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TopicTabs } from './topic-tabs'

describe('TopicTabs', () => {
  it('marca "Trending" como tab activo con underline accent', () => {
    render(<TopicTabs />)
    const active = screen.getByText('Trending')
    expect(active).toHaveClass('font-caption', 'font-semibold', 'text-text-primary')
    expect(active.nextElementSibling).toHaveClass('bg-accent-primary')
  })

  it('los tabs inactivos son presentacionales: ni botones ni links muertos', () => {
    render(<TopicTabs />)
    for (const label of ['Latest', 'Best of the month']) {
      expect(screen.getByText(label)).toHaveClass('text-text-muted')
      expect(screen.queryByRole('button', { name: label })).toBeNull()
      expect(screen.queryByRole('link', { name: label })).toBeNull()
    }
  })
})
