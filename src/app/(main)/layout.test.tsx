import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import MainLayout from './layout'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}))

describe('(main) layout', () => {
  it('compone TopNav + children + Footer', () => {
    render(
      <MainLayout>
        <p>contenido de la página</p>
      </MainLayout>
    )
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByText('contenido de la página')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('sin sesión (default de la f3): el nav muestra Sign in / Get started y no Write', () => {
    render(
      <MainLayout>
        <p>contenido</p>
      </MainLayout>
    )
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get started' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Write' })).toBeNull()
  })
})
