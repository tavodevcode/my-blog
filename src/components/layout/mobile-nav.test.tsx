import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MobileNav } from './mobile-nav'

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string>(),
}))

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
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
    render(<MobileNav />)
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toHaveClass('md:hidden')
  })

  it('renderiza el logo gusblog centrado como link a / con heading 19', () => {
    render(<MobileNav />)
    const logo = screen.getByRole('link', { name: 'gusblog' })
    expect(logo).toHaveAttribute('href', '/')
    expect(within(logo).getByText('gusblog')).toHaveClass(
      'font-heading', 'text-[19px]', 'font-bold'
    )
  })

  it('el botón de menú abre un menú accesible con los 4 links de navegación', async () => {
    const user = userEvent.setup()
    render(<MobileNav user={USER} />)

    const menuButton = screen.getByRole('button', { name: 'Open menu' })
    expect(menuButton).toHaveAttribute('aria-haspopup', 'menu')
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).toBeNull()

    await user.click(menuButton)

    const menu = screen.getByRole('menu', { name: 'Sections' })
    const items = within(menu).getAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'Stories', 'Topics', 'Authors', 'About',
    ])
    expect(items[0]).toHaveAttribute('href', '/')
    expect(items[1]).toHaveAttribute('href', '/topics')
    expect(items[2]).toHaveAttribute('href', '/authors')
    expect(items[3]).toHaveAttribute('href', '/about')
  })

  it('marca el item activo del menú según pathname (paridad con TopNav)', async () => {
    usePathnameMock.mockReturnValue('/topic/poesia')
    const user = userEvent.setup()
    render(<MobileNav user={USER} />)

    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(screen.getByRole('menuitem', { name: 'Topics' }))
      .toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('menuitem', { name: 'Stories' }))
      .not.toHaveAttribute('aria-current')
  })

  it('sin usuario el menú añade Sign in y Get started, y el icono de la derecha lleva a /signin', async () => {
    const user = userEvent.setup()
    render(<MobileNav />)

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin')

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('menu', { name: 'Sections' })
    expect(within(menu).getByRole('menuitem', { name: 'Sign in' }))
      .toHaveAttribute('href', '/signin')
    expect(within(menu).getByRole('menuitem', { name: 'Get started' }))
      .toHaveAttribute('href', '/signup')
  })

  it('con usuario muestra el UserMenu (avatar 30 con stroke crayon) en vez de Sign in', () => {
    render(<MobileNav user={USER} />)
    expect(
      screen.getByRole('button', { name: `Account menu for ${USER.name}` })
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: USER.name })).toHaveAttribute('width', '30')
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  })

  it('el icono search enlaza a /search', () => {
    render(<MobileNav />)
    expect(screen.getByRole('link', { name: 'Search stories' }))
      .toHaveAttribute('href', '/search')
  })

  it('en /post/[slug] no se renderiza (el artículo usa su M Article Bar)', () => {
    usePathnameMock.mockReturnValue('/post/el-rio-recuerda')
    render(<MobileNav user={USER} />)
    expect(screen.queryByRole('navigation', { name: 'Mobile' })).toBeNull()
  })

  it('en /search no se renderiza (los frames qadJm/Tyr47 abren con el campo de búsqueda)', () => {
    usePathnameMock.mockReturnValue('/search')
    render(<MobileNav user={USER} />)
    expect(screen.queryByRole('navigation', { name: 'Mobile' })).toBeNull()
  })

  it('Escape cierra el menú', async () => {
    const user = userEvent.setup()
    render(<MobileNav user={USER} />)

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
