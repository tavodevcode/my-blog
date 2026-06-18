import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { UserMenu } from './user-menu'

vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

const USER = { name: 'Margaret Finch', avatarUrl: '/images/generated-1781129325239.png' }

// El UserMenu usa useTranslations: se renderiza con NextIntlClientProvider (es).
// Los labels (aria-label y textos de los items) se afirman en español.
describe('UserMenu', () => {
  it('en reposo es el avatar del diseño dentro de un botón con menú cerrado', () => {
    renderWithIntl(<UserMenu {...USER} />)
    const button = screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('img', { name: USER.name })).toHaveClass('border-crayon')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('sin avatar (usuario recién registrado) muestra el monograma con stroke crayon', () => {
    renderWithIntl(<UserMenu name='Nova Reyes' avatarUrl={null} />)
    expect(screen.queryByRole('img')).toBeNull()
    const button = screen.getByRole('button', { name: 'Menú de cuenta de Nova Reyes' })
    expect(button).toHaveTextContent('N')
  })

  it('acepta size para el avatar (30 en el MobileNav de la f21)', () => {
    renderWithIntl(<UserMenu {...USER} size={30} />)
    expect(screen.getByRole('img', { name: USER.name })).toHaveAttribute('width', '30')
  })

  it('al abrirlo expone Dashboard, Your Library, Settings y Sign out en ese orden', async () => {
    const user = userEvent.setup()
    renderWithIntl(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` }))

    expect(screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` }))
      .toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu', { name: 'Cuenta' })
    const items = screen.getAllByRole('menuitem')
    expect(items).toHaveLength(4)

    expect(items[0]).toHaveTextContent('Panel')
    expect(items[0]).toHaveAttribute('href', '/dashboard')
    expect(items[1]).toHaveTextContent('Tu biblioteca')
    expect(items[1]).toHaveAttribute('href', '/library')
    expect(items[2]).toHaveTextContent('Ajustes')
    expect(items[2]).toHaveAttribute('href', '/settings')
    expect(items[3]).toHaveTextContent('Cerrar sesión')
    expect(items[3]).toHaveAttribute('type', 'submit')

    for (const item of items) expect(menu).toContainElement(item)
  })

  it('clicar Dashboard cierra el menú', async () => {
    const user = userEvent.setup()
    renderWithIntl(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Panel' }))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('clicar Your Library cierra el menú', async () => {
    const user = userEvent.setup()
    renderWithIntl(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Tu biblioteca' }))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Escape cierra el menú', async () => {
    const user = userEvent.setup()
    renderWithIntl(<UserMenu {...USER} />)

    await user.click(screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('un click fuera cierra el menú', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <div>
        <p>fuera</p>
        <UserMenu {...USER} />
      </div>
    )

    await user.click(screen.getByRole('button', { name: `Menú de cuenta de ${USER.name}` }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByText('fuera'))
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
