import { screen, within } from '@testing-library/react'
import { createElement, forwardRef } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { TopNav } from './top-nav'

// El active-state usa el usePathname LOCALE-AWARE de @/i18n/navigation (path sin
// prefijo). Lo mockeamos controlable (sobreescribe el stub global del setup) y
// stubbeamos el Link a un <a href> plano. Los labels vienen de useTranslations
// (es por defecto vía renderWithIntl), así que los nombres accesibles están en
// español; los hrefs (sin prefijo) no cambian.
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
  return {
    Link,
    usePathname: usePathnameMock,
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  }
})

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
    renderWithIntl(<TopNav />)
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
  })

  it('renderiza el logo gusblog como link a / con tipografía heading', () => {
    renderWithIntl(<TopNav />)
    const logo = screen.getByRole('link', { name: 'gusblog' })
    expect(logo).toHaveAttribute('href', '/')
    const text = within(logo).getByText('gusblog')
    expect(text).toHaveClass('font-heading', 'text-2xl', 'font-bold')
  })

  it('renderiza los 4 links de navegación con sus rutas', () => {
    renderWithIntl(<TopNav />)
    expect(screen.getByRole('link', { name: 'Historias' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Temas' })).toHaveAttribute('href', '/topics')
    expect(screen.getByRole('link', { name: 'Autores' })).toHaveAttribute('href', '/authors')
    expect(screen.getByRole('link', { name: 'Acerca de' })).toHaveAttribute('href', '/about')
  })

  it.each([
    ['/', 'Historias'],
    ['/topics', 'Temas'],
    ['/topic/poesia', 'Temas'],
    ['/authors', 'Autores'],
    ['/author/margaret', 'Autores'],
    ['/about', 'Acerca de'],
  ])('marca el link activo según pathname: %s -> %s', (pathname, activeLabel) => {
    usePathnameMock.mockReturnValue(pathname)
    renderWithIntl(<TopNav />)
    const active = screen.getByRole('link', { name: activeLabel })
    expect(active).toHaveAttribute('aria-current', 'page')
    for (const label of ['Historias', 'Temas', 'Autores', 'Acerca de']) {
      if (label === activeLabel) continue
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('en rutas fuera de las 4 secciones no marca ningún link activo', () => {
    usePathnameMock.mockReturnValue('/post/un-slug')
    renderWithIntl(<TopNav />)
    for (const label of ['Historias', 'Temas', 'Autores', 'Acerca de']) {
      expect(screen.getByRole('link', { name: label })).not.toHaveAttribute('aria-current')
    }
  })

  it('currentPath tiene prioridad sobre usePathname (showcase de /styleguide)', () => {
    usePathnameMock.mockReturnValue('/styleguide')
    renderWithIntl(<TopNav currentPath='/' />)
    expect(screen.getByRole('link', { name: 'Historias' })).toHaveAttribute('aria-current', 'page')
  })

  it('el Search Pill enlaza a /search con nombre accesible y placeholder Geist 13 muted', () => {
    renderWithIntl(<TopNav />)
    const pill = screen.getByRole('link', { name: /buscar historias/i })
    expect(pill).toHaveAttribute('href', '/search')
    expect(within(pill).getByText(/buscar historias/i)).toHaveClass(
      'font-caption', 'text-[13px]', 'text-text-muted'
    )
  })

  it('sin usuario: Sign in (secondary -> /signin) y Get started (primary -> /signup)', () => {
    renderWithIntl(<TopNav />)
    const signIn = screen.getByRole('link', { name: 'Iniciar sesión' })
    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signIn).toHaveClass('bg-surface-card')
    const getStarted = screen.getByRole('link', { name: 'Empezar' })
    expect(getStarted).toHaveAttribute('href', '/signup')
    expect(getStarted).toHaveClass('bg-accent-primary')
    expect(screen.queryByRole('link', { name: 'Escribir' })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('con usuario: Write (primary -> /write) y Avatar con stroke crayon', () => {
    renderWithIntl(<TopNav user={USER} />)
    const write = screen.getByRole('link', { name: 'Escribir' })
    expect(write).toHaveAttribute('href', '/write')
    expect(write).toHaveClass('bg-accent-primary')
    const avatar = screen.getByRole('img', { name: USER.name })
    expect(avatar).toHaveClass('border-crayon')
    expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Empezar' })).toBeNull()
  })

  it('con usuario: el avatar es un botón con menú accesible (Sign out, f8)', () => {
    renderWithIntl(<TopNav user={USER} />)
    const menuButton = screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` })
    expect(menuButton).toHaveAttribute('aria-haspopup', 'menu')
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  })

  it('dibuja la Nav Wavy Rule como SVG decorativo estirado al ancho', () => {
    const { container } = renderWithIntl(<TopNav />)
    const rule = container.querySelector('svg[viewBox="0 0 1440 3"]')
    expect(rule).not.toBeNull()
    expect(rule).toHaveAttribute('aria-hidden', 'true')
    expect(rule).toHaveAttribute('preserveAspectRatio', 'none')
    expect(rule).toHaveClass('text-border-subtle')
  })

  it('incluye el selector de idioma (ES/EN) junto al theme toggle', () => {
    renderWithIntl(<TopNav />)
    const group = screen.getByRole('group', { name: 'Idioma' })
    expect(within(group).getByRole('button', { name: 'Español', pressed: true })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Inglés', pressed: false })).toBeInTheDocument()
  })
})
