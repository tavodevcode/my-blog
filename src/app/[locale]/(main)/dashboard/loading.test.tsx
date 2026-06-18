import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import DashboardLoading from './loading'

describe('dashboard loading — skeleton de stats y stories', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<DashboardLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando tus historias…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra 3 stat cards y una lista de filas fantasma (sin malla de cards)', () => {
    renderWithIntl(<DashboardLoading />)
    // El dashboard no usa PostCardSkeleton: son stat cards + story rows.
    expect(screen.queryAllByTestId('post-card-skeleton')).toHaveLength(0)
    const stats = screen.getByRole('region', { name: 'Tus estadísticas' })
    expect(stats.children).toHaveLength(3)
    const stories = screen.getByRole('region', { name: 'Tus historias' })
    const list = stories.querySelector('div')
    expect(list?.children).toHaveLength(4)
  })
})
