import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TabBar } from './tab-bar'

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string>(),
}))

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
}))

describe('TabBar', () => {
  beforeEach(() => {
    usePathnameMock.mockReturnValue('/')
  })

  it('es una barra fija inferior solo-mobile sobre surface-card', () => {
    render(<TabBar />)
    const bar = screen.getByRole('navigation', { name: 'Mobile tabs' })
    expect(bar).toHaveClass('fixed', 'bottom-0', 'md:hidden', 'bg-surface-card')
  })

  it('renderiza los 5 items con sus rutas: home, search, write, library, profile', () => {
    render(<TabBar />)
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/search')
    expect(screen.getByRole('link', { name: 'Write a story' })).toHaveAttribute('href', '/write')
    expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('href', '/library')
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/settings')
  })

  it('el botón central Write es el círculo crayon 46 con la pluma blanca', () => {
    render(<TabBar />)
    const write = screen.getByRole('link', { name: 'Write a story' })
    expect(write).toHaveClass('h-[46px]', 'w-[46px]', 'rounded-full', 'shadow-crayon')
    expect(write.querySelector('svg[viewBox="0 0 32 32"] path'))
      .toHaveClass('fill-accent-primary', 'stroke-crayon')
  })

  it.each([
    ['/', 'Home'],
    ['/search', 'Search'],
    ['/library', 'Library'],
    ['/settings', 'Profile'],
  ])('marca el item activo según la ruta: %s -> %s', (pathname, activeLabel) => {
    usePathnameMock.mockReturnValue(pathname)
    render(<TabBar />)
    const active = screen.getByRole('link', { name: activeLabel })
    expect(active).toHaveAttribute('aria-current', 'page')
    expect(active).toHaveClass('text-accent-primary')
    for (const label of ['Home', 'Search', 'Library', 'Profile']) {
      if (label === activeLabel) continue
      const link = screen.getByRole('link', { name: label })
      expect(link).not.toHaveAttribute('aria-current')
      expect(link).toHaveClass('text-text-muted')
    }
  })

  it('marca Profile activo también en el perfil de autor (frame tC60Z, f22)', () => {
    usePathnameMock.mockReturnValue('/author/mayalinde')
    render(<TabBar />)
    const profile = screen.getByRole('link', { name: 'Profile' })
    expect(profile).toHaveAttribute('aria-current', 'page')
    expect(profile).toHaveClass('text-accent-primary')
    for (const label of ['Home', 'Search', 'Library']) {
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('en una ruta de detalle (/post/[slug]) ningún item queda activo', () => {
    usePathnameMock.mockReturnValue('/post/el-rio-recuerda')
    render(<TabBar />)
    for (const label of ['Home', 'Search', 'Library', 'Profile']) {
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('lleva la regla wavy superior como separador decorativo', () => {
    render(<TabBar />)
    const bar = screen.getByRole('navigation', { name: 'Mobile tabs' })
    const rule = bar.querySelector('svg[viewBox="0 0 1440 3"]')
    expect(rule).not.toBeNull()
    expect(rule).toHaveClass('top-0', 'text-border-subtle')
  })
})
