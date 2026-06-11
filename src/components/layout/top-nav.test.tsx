import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TopNav } from './top-nav'

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string>(),
}))

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
}))

// El UserMenu del nav importa la Server Action de signout; en jsdom se mockea.
vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

const USER = { name: 'Margaret Finch', avatarUrl: '/images/generated-1781129325239.png' }

describe('TopNav', () => {
  beforeEach(() => {
    usePathnameMock.mockReturnValue('/')
  })

  it('expone el landmark navigation con nombre accesible', () => {
    render(<TopNav />)
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it('renderiza el logo gusblog como link a / con tipografía heading', () => {
    render(<TopNav />)
    const logo = screen.getByRole('link', { name: 'gusblog' })
    expect(logo).toHaveAttribute('href', '/')
    const text = within(logo).getByText('gusblog')
    expect(text).toHaveClass('font-heading', 'text-2xl', 'font-bold')
  })

  it('renderiza los 4 links de navegación con sus rutas', () => {
    render(<TopNav />)
    expect(screen.getByRole('link', { name: 'Stories' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Topics' })).toHaveAttribute('href', '/topics')
    expect(screen.getByRole('link', { name: 'Authors' })).toHaveAttribute('href', '/authors')
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
  })

  it.each([
    ['/', 'Stories'],
    ['/topics', 'Topics'],
    ['/topic/poesia', 'Topics'],
    ['/authors', 'Authors'],
    ['/author/margaret', 'Authors'],
    ['/about', 'About'],
  ])('marca el link activo según pathname: %s -> %s', (pathname, activeLabel) => {
    usePathnameMock.mockReturnValue(pathname)
    render(<TopNav />)
    const active = screen.getByRole('link', { name: activeLabel })
    expect(active).toHaveAttribute('aria-current', 'page')
    for (const label of ['Stories', 'Topics', 'Authors', 'About']) {
      if (label === activeLabel) continue
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('en rutas fuera de las 4 secciones no marca ningún link activo', () => {
    usePathnameMock.mockReturnValue('/post/un-slug')
    render(<TopNav />)
    for (const label of ['Stories', 'Topics', 'Authors', 'About']) {
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('currentPath tiene prioridad sobre usePathname (showcase de /styleguide)', () => {
    usePathnameMock.mockReturnValue('/styleguide')
    render(<TopNav currentPath='/' />)
    expect(screen.getByRole('link', { name: 'Stories' })).toHaveAttribute('aria-current', 'page')
  })

  it('el Search Pill enlaza a /search con nombre accesible y placeholder Geist 13 muted', () => {
    render(<TopNav />)
    const pill = screen.getByRole('link', { name: /search stories/i })
    expect(pill).toHaveAttribute('href', '/search')
    expect(within(pill).getByText(/search stories/i)).toHaveClass(
      'font-caption', 'text-[13px]', 'text-text-muted'
    )
  })

  it('sin usuario: Sign in (secondary -> /signin) y Get started (primary -> /signup)', () => {
    render(<TopNav />)
    const signIn = screen.getByRole('link', { name: 'Sign in' })
    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signIn).toHaveClass('bg-surface-card')
    const getStarted = screen.getByRole('link', { name: 'Get started' })
    expect(getStarted).toHaveAttribute('href', '/signup')
    expect(getStarted).toHaveClass('bg-accent-primary')
    expect(screen.queryByRole('link', { name: 'Write' })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('con usuario: Write (primary -> /write) y Avatar con stroke crayon', () => {
    render(<TopNav user={USER} />)
    const write = screen.getByRole('link', { name: 'Write' })
    expect(write).toHaveAttribute('href', '/write')
    expect(write).toHaveClass('bg-accent-primary')
    const avatar = screen.getByRole('img', { name: USER.name })
    expect(avatar).toHaveClass('border-crayon')
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Get started' })).toBeNull()
  })

  it('con usuario: el avatar es un botón con menú accesible (Sign out, f8)', () => {
    render(<TopNav user={USER} />)
    const menuButton = screen.getByRole('button', { name: `Account menu for ${USER.name}` })
    expect(menuButton).toHaveAttribute('aria-haspopup', 'menu')
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  })

  it('dibuja la Nav Wavy Rule como SVG decorativo estirado al ancho', () => {
    const { container } = render(<TopNav />)
    const rule = container.querySelector('svg[viewBox="0 0 1440 3"]')
    expect(rule).not.toBeNull()
    expect(rule).toHaveAttribute('aria-hidden', 'true')
    expect(rule).toHaveAttribute('preserveAspectRatio', 'none')
    expect(rule).toHaveClass('text-border-subtle')
  })
})
