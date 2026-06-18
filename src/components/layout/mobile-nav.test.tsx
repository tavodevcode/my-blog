import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement, forwardRef } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { MobileNav } from './mobile-nav'

// El active-state y el selector usan @/i18n/navigation: mock controlable del
// usePathname (sin prefijo) + Link stub. Labels en español (renderWithIntl, es).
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

// El LanguageSwitcher importa routing (que tira de next-intl) y vive ahora dentro
// del menú: lo mockeamos a un grupo accesible reconocible para afirmar su ubicación.
vi.mock('@/components/ui/language-switcher', () => ({
  LanguageSwitcher: () => createElement('div', { role: 'group', 'aria-label': 'Idioma' }, 'ES|EN'),
}))

// El UserMenu importa la Server Action de signout; en jsdom se mockea.
vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

const USER = { name: 'Margaret Finch', avatarUrl: '/images/generated-1781129325239.png' }

describe('MobileNav', () => {
  beforeEach(() => {
    usePathnameMock.mockReturnValue('/')
  })

  it('expone el landmark navigation "Mobile" solo-mobile (md:hidden)', () => {
    renderWithIntl(<MobileNav />)
    expect(screen.getByRole('navigation', { name: 'Móvil' })).toHaveClass('md:hidden')
  })

  it('renderiza el logo gusblog centrado como link a / con heading 19', () => {
    renderWithIntl(<MobileNav />)
    const logo = screen.getByRole('link', { name: 'gusblog' })
    expect(logo).toHaveAttribute('href', '/')
    expect(within(logo).getByText('gusblog')).toHaveClass(
      'font-heading', 'text-[19px]', 'font-bold'
    )
  })

  it('el botón de menú abre un menú accesible con los 4 links de navegación', async () => {
    const user = userEvent.setup()
    renderWithIntl(<MobileNav user={USER} />)

    const menuButton = screen.getByRole('button', { name: 'Abrir menú' })
    expect(menuButton).toHaveAttribute('aria-haspopup', 'menu')
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).toBeNull()

    await user.click(menuButton)

    const menu = screen.getByRole('menu', { name: 'Secciones' })
    const items = within(menu).getAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'Historias', 'Temas', 'Autores', 'Acerca de',
    ])
    expect(items[0]).toHaveAttribute('href', '/')
    expect(items[1]).toHaveAttribute('href', '/topics')
    expect(items[2]).toHaveAttribute('href', '/authors')
    expect(items[3]).toHaveAttribute('href', '/about')
  })

  it('marca el item activo del menú según pathname (paridad con TopNav)', async () => {
    usePathnameMock.mockReturnValue('/topic/poesia')
    const user = userEvent.setup()
    renderWithIntl(<MobileNav user={USER} />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    expect(screen.getByRole('menuitem', { name: 'Temas' }))
      .toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('menuitem', { name: 'Historias' }))
      .not.toHaveAttribute('aria-current')
  })

  it('sin usuario el menú añade Sign in y Get started, y el icono de la derecha lleva a /signin', async () => {
    const user = userEvent.setup()
    renderWithIntl(<MobileNav />)

    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/signin')

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    const menu = screen.getByRole('menu', { name: 'Secciones' })
    expect(within(menu).getByRole('menuitem', { name: 'Iniciar sesión' }))
      .toHaveAttribute('href', '/signin')
    expect(within(menu).getByRole('menuitem', { name: 'Empezar' }))
      .toHaveAttribute('href', '/signup')
  })

  it('con usuario muestra el UserMenu (avatar 30 con stroke crayon) en vez de Sign in', () => {
    renderWithIntl(<MobileNav user={USER} />)
    expect(
      screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` })
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: USER.name })).toHaveAttribute('width', '30')
    expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).toBeNull()
  })

  it('el icono search enlaza a /search', () => {
    renderWithIntl(<MobileNav />)
    expect(screen.getByRole('link', { name: 'Buscar historias' }))
      .toHaveAttribute('href', '/search')
  })

  it('el selector de idioma NO está en la barra superior (cerrado el menú no se renderiza)', () => {
    // En PvN67 la barra es ☰ | logo | theme+search+avatar, sin selector inline:
    // meterlo solapaba el logo a 390px. Vive dentro del menú (abajo).
    renderWithIntl(<MobileNav user={USER} />)
    expect(screen.queryByRole('group', { name: 'Idioma' })).toBeNull()
  })

  it('el selector de idioma vive DENTRO del menú, etiquetado, para usuario autenticado', async () => {
    const user = userEvent.setup()
    renderWithIntl(<MobileNav user={USER} />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    const menu = screen.getByRole('menu', { name: 'Secciones' })
    expect(within(menu).getByText('Idioma')).toBeInTheDocument()
    expect(within(menu).getByRole('group', { name: 'Idioma' })).toBeInTheDocument()
  })

  it('el selector de idioma también aparece en el menú para usuario anónimo', async () => {
    const user = userEvent.setup()
    renderWithIntl(<MobileNav />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    const menu = screen.getByRole('menu', { name: 'Secciones' })
    expect(within(menu).getByRole('group', { name: 'Idioma' })).toBeInTheDocument()
  })

  it('en /post/[slug] no se renderiza (el artículo usa su M Article Bar)', () => {
    usePathnameMock.mockReturnValue('/post/el-rio-recuerda')
    renderWithIntl(<MobileNav user={USER} />)
    expect(screen.queryByRole('navigation', { name: 'Móvil' })).toBeNull()
  })

  it('en /search no se renderiza (los frames qadJm/Tyr47 abren con el campo de búsqueda)', () => {
    usePathnameMock.mockReturnValue('/search')
    renderWithIntl(<MobileNav user={USER} />)
    expect(screen.queryByRole('navigation', { name: 'Móvil' })).toBeNull()
  })

  it('Escape cierra el menú', async () => {
    const user = userEvent.setup()
    renderWithIntl(<MobileNav user={USER} />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
