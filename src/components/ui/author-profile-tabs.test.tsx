import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthorProfileTabs } from './author-profile-tabs'

describe('AuthorProfileTabs', () => {
  it('"Stories" es el tab activo: Geist semibold con underline accent', () => {
    render(<AuthorProfileTabs />)
    const active = screen.getByText('Stories')
    expect(active).toHaveClass('font-caption', 'font-semibold', 'text-text-primary')
    expect(active.nextElementSibling).toHaveClass('bg-accent-primary')
  })

  it('"About" y "Saved" son texto plano muted, presentacionales (sin botones ni links)', () => {
    render(<AuthorProfileTabs />)
    expect(screen.getByText('About')).toHaveClass('text-text-muted')
    expect(screen.getByText('Saved')).toHaveClass('text-text-muted')
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })
})
