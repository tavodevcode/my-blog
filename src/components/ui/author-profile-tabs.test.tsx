import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { AuthorProfileTabs } from './author-profile-tabs'

describe('AuthorProfileTabs', () => {
  it('"Historias" es el tab activo: Geist semibold con underline accent', () => {
    renderWithIntl(<AuthorProfileTabs />)
    const active = screen.getByText('Historias')
    expect(active).toHaveClass('font-caption', 'font-semibold', 'text-text-primary')
    expect(active.nextElementSibling).toHaveClass('bg-accent-primary')
  })

  it('"Acerca de" y "Guardadas" son texto plano muted, presentacionales (sin botones ni links)', () => {
    renderWithIntl(<AuthorProfileTabs />)
    expect(screen.getByText('Acerca de')).toHaveClass('text-text-muted')
    expect(screen.getByText('Guardadas')).toHaveClass('text-text-muted')
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })
})
