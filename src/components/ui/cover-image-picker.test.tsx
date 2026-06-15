import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { CoverImagePicker } from './cover-image-picker'

const OPTIONS = [
  '/images/generated-1.png',
  '/images/generated-2.png',
  '/images/generated-3.png',
]

describe('CoverImagePicker', () => {
  it('sin cover muestra la dropzone con el copy del diseño y sin dialog', () => {
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} />)
    expect(
      screen.getByRole('button', { name: /Add a cover image — drag and drop or browse/ })
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('al activar la dropzone abre el selector con una opción por ilustración', async () => {
    const user = userEvent.setup()
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /Add a cover image/ }))

    const dialog = screen.getByRole('dialog', { name: 'Choose a cover image' })
    expect(within(dialog).getAllByRole('button', { name: /^Use cover/ })).toHaveLength(3)
  })

  it('elegir una ilustración llama a onChange con su ruta y cierra el selector', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /Add a cover image/ }))
    await user.click(screen.getByRole('button', { name: 'Use cover generated-2.png' }))

    expect(onChange).toHaveBeenCalledWith('/images/generated-2.png')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('con cover elegida muestra la imagen y permite quitarla', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<CoverImagePicker options={OPTIONS} value='/images/generated-1.png' onChange={onChange} />)

    const cover = screen.getByRole('img', { name: 'Cover image' })
    expect(cover).toHaveAttribute('src', expect.stringContaining('generated-1.png'))
    expect(screen.queryByRole('button', { name: /Add a cover image/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Remove cover image' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('la dropzone mide 180h en desktop y baja a 120h en mobile (P9L6xs)', () => {
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: /Add a cover image/ }))
      .toHaveClass('h-[180px]', 'max-md:h-[120px]')
  })

  it('el dialog es modal (aria-modal) y al abrir mueve el foco a su primer control (A-004/AA-005)', async () => {
    const user = userEvent.setup()
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /Add a cover image/ }))
    const dialog = screen.getByRole('dialog', { name: 'Choose a cover image' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    // Foco inicial en el primer control del diálogo.
    expect(within(dialog).getByRole('button', { name: 'Use cover generated-1.png' })).toHaveFocus()
  })

  it('Tab cicla dentro del dialog (focus trap): desde el último vuelve al primero', async () => {
    const user = userEvent.setup()
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /Add a cover image/ }))
    const dialog = screen.getByRole('dialog', { name: 'Choose a cover image' })
    const first = within(dialog).getByRole('button', { name: 'Use cover generated-1.png' })
    const last = within(dialog).getByRole('button', { name: 'Use cover generated-3.png' })

    last.focus()
    await user.tab()
    expect(first).toHaveFocus()

    await user.tab({ shift: true })
    expect(last).toHaveFocus()
  })

  it('Escape cierra el dialog y devuelve el foco al disparador', async () => {
    const user = userEvent.setup()
    render(<CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} />)

    const trigger = screen.getByRole('button', { name: /Add a cover image/ })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
