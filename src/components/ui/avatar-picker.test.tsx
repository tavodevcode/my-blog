import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { AvatarPicker } from './avatar-picker'

const OPTIONS = [
  '/images/generated-1781129325239.png',
  '/images/generated-1781129667390.png',
]

describe('AvatarPicker', () => {
  it('con avatar muestra el retrato actual con stroke crayon', () => {
    renderWithIntl(
      <AvatarPicker options={OPTIONS} value={OPTIONS[0]} onChange={vi.fn()} name='June Okafor' />
    )
    expect(screen.getByRole('img', { name: 'June Okafor' })).toHaveClass('border-crayon')
  })

  it('sin avatar muestra el monograma (usuarios nuevos, avatar_url null)', () => {
    renderWithIntl(<AvatarPicker options={OPTIONS} value={null} onChange={vi.fn()} name='Nova Reyes' />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('N')).toBeInTheDocument()
  })

  it('muestra la copy honesta de galería (aquí no hay upload)', () => {
    renderWithIntl(<AvatarPicker options={OPTIONS} value={null} onChange={vi.fn()} name='June' />)
    expect(
      screen.getByText('Elige un retrato ilustrado de la galería de gusblog.')
    ).toBeInTheDocument()
  })

  it('Change photo abre el selector y elegir un retrato llama onChange y cierra', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithIntl(<AvatarPicker options={OPTIONS} value={null} onChange={onChange} name='June' />)

    const trigger = screen.getByRole('button', { name: 'Cambiar foto' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.queryByRole('dialog')).toBeNull()

    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Elige una foto de perfil' })
    expect(dialog).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Usar el retrato generated-1781129667390.png' })
    )
    expect(onChange).toHaveBeenCalledWith('/images/generated-1781129667390.png')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('el retrato ya elegido queda marcado con aria-pressed en el selector', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <AvatarPicker options={OPTIONS} value={OPTIONS[1]} onChange={vi.fn()} name='June' />
    )

    await user.click(screen.getByRole('button', { name: 'Cambiar foto' }))
    expect(
      screen.getByRole('button', { name: 'Usar el retrato generated-1781129667390.png' })
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Usar el retrato generated-1781129325239.png' })
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('el dialog es modal (aria-modal) y al abrir mueve el foco a su primer control (A-004/AA-005)', async () => {
    const user = userEvent.setup()
    renderWithIntl(<AvatarPicker options={OPTIONS} value={null} onChange={vi.fn()} name='June' />)

    await user.click(screen.getByRole('button', { name: 'Cambiar foto' }))
    const dialog = screen.getByRole('dialog', { name: 'Elige una foto de perfil' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(
      within(dialog).getByRole('button', { name: 'Usar el retrato generated-1781129325239.png' })
    ).toHaveFocus()
  })

  it('Escape cierra el dialog y devuelve el foco al disparador (focus trap, A-004)', async () => {
    const user = userEvent.setup()
    renderWithIntl(<AvatarPicker options={OPTIONS} value={null} onChange={vi.fn()} name='June' />)

    const trigger = screen.getByRole('button', { name: 'Cambiar foto' })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
