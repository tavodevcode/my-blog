import { screen } from '@testing-library/react'
import { createElement, forwardRef } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { TabBar } from './tab-bar'

// El active-state usa el usePathname de @/i18n/navigation: mock controlable (sin
// prefijo) + Link stub. Labels (aria-label) en español vía renderWithIntl (es).
const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string>(),
}))

vi.mock('@/i18n/navigation', () => {
  const Link = forwardRef(function MockLink (
    { href, ...props }: { href?: unknown } & Record<string, unknown>,
    ref: unknown
  ) {
    const resolved = typeof href === 'string' ? href : ''
    return createElement('a', { href: resolved, ref, ...props })
  })
  return { Link, usePathname: usePathnameMock }
})

describe('TabBar', () => {
  beforeEach(() => {
    usePathnameMock.mockReturnValue('/')
  })

  it('es una barra fija inferior solo-mobile sobre surface-card', () => {
    renderWithIntl(<TabBar />)
    const bar = screen.getByRole('navigation', { name: 'Pestañas móviles' })
    expect(bar).toHaveClass('fixed', 'bottom-0', 'md:hidden', 'bg-surface-card')
  })

  it('renderiza los 5 items con sus rutas: home, search, write, library, profile', () => {
    renderWithIntl(<TabBar />)
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Buscar' })).toHaveAttribute('href', '/search')
    expect(screen.getByRole('link', { name: 'Escribir una historia' })).toHaveAttribute('href', '/write')
    expect(screen.getByRole('link', { name: 'Biblioteca' })).toHaveAttribute('href', '/library')
    expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/settings')
  })

  it('el botón central Write es el círculo crayon 46 con la pluma blanca', () => {
    renderWithIntl(<TabBar />)
    const write = screen.getByRole('link', { name: 'Escribir una historia' })
    expect(write).toHaveClass('h-[46px]', 'w-[46px]', 'rounded-full', 'shadow-crayon')
    expect(write.querySelector('svg[viewBox="0 0 32 32"] path'))
      .toHaveClass('fill-accent-primary', 'stroke-crayon')
  })

  it.each([
    ['/', 'Inicio'],
    ['/search', 'Buscar'],
    ['/library', 'Biblioteca'],
    ['/settings', 'Perfil'],
  ])('marca el item activo según la ruta: %s -> %s', (pathname, activeLabel) => {
    usePathnameMock.mockReturnValue(pathname)
    renderWithIntl(<TabBar />)
    const active = screen.getByRole('link', { name: activeLabel })
    expect(active).toHaveAttribute('aria-current', 'page')
    expect(active).toHaveClass('text-accent-text')
    for (const label of ['Inicio', 'Buscar', 'Biblioteca', 'Perfil']) {
      if (label === activeLabel) continue
      const link = screen.getByRole('link', { name: label })
      expect(link).not.toHaveAttribute('aria-current')
      expect(link).toHaveClass('text-text-muted')
    }
  })

  it('marca Profile activo también en el perfil de autor (frame tC60Z, f22)', () => {
    usePathnameMock.mockReturnValue('/author/mayalinde')
    renderWithIntl(<TabBar />)
    const profile = screen.getByRole('link', { name: 'Perfil' })
    expect(profile).toHaveAttribute('aria-current', 'page')
    expect(profile).toHaveClass('text-accent-text')
    for (const label of ['Inicio', 'Buscar', 'Biblioteca']) {
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('en una ruta de detalle (/post/[slug]) ningún item queda activo', () => {
    usePathnameMock.mockReturnValue('/post/el-rio-recuerda')
    renderWithIntl(<TabBar />)
    for (const label of ['Inicio', 'Buscar', 'Biblioteca', 'Perfil']) {
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('lleva la regla wavy superior como separador decorativo', () => {
    renderWithIntl(<TabBar />)
    const bar = screen.getByRole('navigation', { name: 'Pestañas móviles' })
    const rule = bar.querySelector('svg[viewBox="0 0 1440 3"]')
    expect(rule).not.toBeNull()
    expect(rule).toHaveClass('top-0', 'text-border-subtle')
  })
})
