import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { TopicTabs } from './topic-tabs'

describe('TopicTabs', () => {
  it('marca "En tendencia" como tab activo con underline accent', () => {
    renderWithIntl(<TopicTabs />)
    const active = screen.getByText('En tendencia')
    expect(active).toHaveClass('font-caption', 'font-semibold', 'text-text-primary')
    expect(active.nextElementSibling).toHaveClass('bg-accent-primary')
  })

  it('los tabs inactivos son presentacionales: ni botones ni links muertos', () => {
    renderWithIntl(<TopicTabs />)
    for (const label of ['Recientes', 'Lo mejor del mes']) {
      expect(screen.getByText(label)).toHaveClass('text-text-muted')
      expect(screen.queryByRole('button', { name: label })).toBeNull()
      expect(screen.queryByRole('link', { name: label })).toBeNull()
    }
  })
})
