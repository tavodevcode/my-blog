import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { ArticleMoreMenu } from './article-more-menu'

const POST = { slug: 'el-rio-recuerda', title: 'El río recuerda' }
const EXPECTED_URL = 'http://localhost:3000/post/el-rio-recuerda'
const ENCODED_TITLE = encodeURIComponent(POST.title)
const ENCODED_URL = encodeURIComponent(EXPECTED_URL)

const writeText = vi.fn().mockResolvedValue(undefined)

// userEvent.setup() instala su propio stub de navigator.clipboard, así que el
// mock se define DESPUÉS del setup (no en un beforeEach) para que el componente
// llame a nuestro espía y no al stub de userEvent.
function setupUser () {
  const user = userEvent.setup()
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText }, configurable: true, writable: true,
  })
  return user
}

describe('ArticleMoreMenu', () => {
  beforeEach(() => {
    writeText.mockClear()
  })
  afterEach(() => {
    if ('clipboard' in navigator) {
      // Borramos la prop redefinida para volver al navigator base de jsdom.
      delete (navigator as unknown as Record<string, unknown>).clipboard
    }
  })

  it('en reposo es un trigger Ellipsis con el menú cerrado', () => {
    const { container } = renderWithIntl(<ArticleMoreMenu {...POST} />)
    const button = screen.getByRole('button', { name: 'Más opciones' })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveClass('text-text-secondary')
    expect(container.querySelector('svg')).toHaveClass('h-5', 'w-5')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('al abrirlo expone Copy link, Share on X y Share via email en ese orden', async () => {
    const user = setupUser()
    renderWithIntl(<ArticleMoreMenu {...POST} />)

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))

    expect(screen.getByRole('button', { name: 'Más opciones' }))
      .toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu', { name: 'Más opciones' })
    const items = screen.getAllByRole('menuitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Copiar enlace')
    expect(items[1]).toHaveTextContent('Compartir en X')
    expect(items[2]).toHaveTextContent('Compartir por correo')
    for (const item of items) expect(menu).toContainElement(item)
  })

  it('el href de "Share on X" es la intent URL con título y enlace codificados, en pestaña nueva y rel seguro', async () => {
    const user = setupUser()
    renderWithIntl(<ArticleMoreMenu {...POST} />)

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))

    const x = screen.getByRole('menuitem', { name: 'Compartir en X' })
    expect(x).toHaveAttribute(
      'href',
      `https://twitter.com/intent/tweet?text=${ENCODED_TITLE}&url=${ENCODED_URL}`
    )
    expect(x).toHaveAttribute('target', '_blank')
    expect(x).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('el href de "Share via email" es un mailto con subject (título) y body (enlace) codificados', async () => {
    const user = setupUser()
    renderWithIntl(<ArticleMoreMenu {...POST} />)

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))

    expect(screen.getByRole('menuitem', { name: 'Compartir por correo' })).toHaveAttribute(
      'href',
      `mailto:?subject=${ENCODED_TITLE}&body=${ENCODED_URL}`
    )
  })

  it('"Copy link" copia la URL canónica, muestra la confirmación y cierra el menú', async () => {
    const user = setupUser()
    renderWithIntl(<ArticleMoreMenu {...POST} />)

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    await user.click(screen.getByRole('menuitem', { name: 'Copiar enlace' }))

    expect(writeText).toHaveBeenCalledWith(EXPECTED_URL)
    expect(await screen.findByText('Enlace copiado')).toBeInTheDocument()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Escape cierra el menú', async () => {
    const user = setupUser()
    renderWithIntl(<ArticleMoreMenu {...POST} />)

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('un click fuera cierra el menú', async () => {
    const user = setupUser()
    renderWithIntl(
      <div>
        <p>fuera</p>
        <ArticleMoreMenu {...POST} />
      </div>
    )

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.click(screen.getByText('fuera'))
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
