import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UserMenu } from './user-menu'

vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

const USER = { name: 'Margaret Finch', avatarUrl: '/images/generated-1781129325239.png' }

describe('UserMenu', () => {
  it('en reposo es el avatar del diseño dentro de un botón con menú cerrado', () => {
    render(<UserMenu {...USER} />)
    const button = screen.getByRole('button', { name: `Account menu for ${USER.name}` })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('img', { name: USER.name })).toHaveClass('border-crayon')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('sin avatar (usuario recién registrado) muestra el monograma con stroke crayon', () => {
    render(<UserMenu name='Nova Reyes' avatarUrl={null} />)
    expect(screen.queryByRole('img')).toBeNull()
    const button = screen.getByRole('button', { name: 'Account menu for Nova Reyes' })
    expect(button).toHaveTextContent('N')
  })

  it('acepta size para el avatar (30 en el MobileNav de la f21)', () => {
    render(<UserMenu {...USER} size={30} />)
    expect(screen.getByRole('img', { name: USER.name })).toHaveAttribute('width', '30')
  })

  it('al abrirlo expone Dashboard, Your Library, Settings y Sign out en ese orden', async () => {
    const user = userEvent.setup()
    render(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Account menu for ${USER.name}` }))

    expect(screen.getByRole('button', { name: `Account menu for ${USER.name}` }))
      .toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu', { name: 'Account' })
    const items = screen.getAllByRole('menuitem')
    expect(items).toHaveLength(4)

    expect(items[0]).toHaveTextContent('Dashboard')
    expect(items[0]).toHaveAttribute('href', '/dashboard')
    expect(items[1]).toHaveTextContent('Your Library')
    expect(items[1]).toHaveAttribute('href', '/library')
    expect(items[2]).toHaveTextContent('Settings')
    expect(items[2]).toHaveAttribute('href', '/settings')
    expect(items[3]).toHaveTextContent('Sign out')
    expect(items[3]).toHaveAttribute('type', 'submit')

    for (const item of items) expect(menu).toContainElement(item)
  })

  it('clicar Dashboard cierra el menú', async () => {
    const user = userEvent.setup()
    render(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Account menu for ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Dashboard' }))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('clicar Your Library cierra el menú', async () => {
    const user = userEvent.setup()
    render(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Account menu for ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Your Library' }))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Escape cierra el menú', async () => {
    const user = userEvent.setup()
    render(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Account menu for ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('un click fuera cierra el menú', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <p>fuera</p>
        <UserMenu {...USER} />
      </div>
    )

    await user.click(screen.getByRole('button', { name: `Account menu for ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByText('fuera'))
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
