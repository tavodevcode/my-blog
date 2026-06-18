import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { renderWithIntl } from '@/test/render-intl'
import { CoverImagePicker } from './cover-image-picker'

// La galería sigue funcionando offline (rutas de public/images). El upload a
// Storage (browse/drag) usa el cliente @supabase/ssr; se mockea para no tocar
// la red en unit (la RLS real se cubre en cover-storage.int.test.ts y el flujo
// completo en e2e/cover-upload.spec.ts). El test del rechazo por tipo no llega
// a invocarlo: la validación pura corta antes. i18n (f57): copy y errores desde
// forms.write.coverPicker (por defecto español en el test).
vi.mock('@/lib/supabase/client', () => ({
  createClient: vi.fn(() => ({})),
}))

const OPTIONS = [
  '/images/generated-1.png',
  '/images/generated-2.png',
  '/images/generated-3.png',
]
const UID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'

function renderPicker (props: Partial<React.ComponentProps<typeof CoverImagePicker>> = {}) {
  return renderWithIntl(
    <CoverImagePicker options={OPTIONS} value={null} onChange={vi.fn()} uid={UID} {...props} />
  )
}

describe('CoverImagePicker', () => {
  it('sin cover muestra la dropzone con el copy del diseño y la galería cerrada', () => {
    renderPicker()
    expect(
      screen.getByRole('button', { name: /Añade una imagen de portada/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))
      .toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('expone un input file que acepta solo png/jpeg/webp (browse)', () => {
    renderPicker()
    const input = screen.getByLabelText('Subir una imagen de portada')
    expect(input).toHaveAttribute('type', 'file')
    expect(input).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp')
  })

  it('"Elegir de la biblioteca" abre el selector con una opción por ilustración', async () => {
    const user = userEvent.setup()
    renderPicker()

    await user.click(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))

    const dialog = screen.getByRole('dialog', { name: 'Elige una imagen de portada' })
    expect(within(dialog).getAllByRole('button', { name: /^Usar la portada/ })).toHaveLength(3)
  })

  it('elegir una ilustración llama a onChange con su ruta y cierra el selector', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderPicker({ onChange })

    await user.click(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))
    await user.click(screen.getByRole('button', { name: 'Usar la portada generated-2.png' }))

    expect(onChange).toHaveBeenCalledWith('/images/generated-2.png')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('arrastrar un archivo no soportado (gif) muestra error y no llama a onChange', async () => {
    const onChange = vi.fn()
    renderPicker({ onChange })

    // Drag-and-drop salta el filtro accept del input (a diferencia de browse):
    // la validación pura es la red de seguridad. Se ejerce vía un drop event.
    const dropzone = screen.getByRole('button', {
      name: /Añade una imagen de portada/,
    })
    const file = new File(['x'], 'animation.gif', { type: 'image/gif' })
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } })

    expect(await screen.findByRole('alert')).toHaveTextContent(/PNG, JPEG o WebP/)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('soltar la dropzone alterna el resaltado de drag-over (border-accent-primary)', () => {
    renderPicker()
    const dropzone = screen.getByRole('button', {
      name: /Añade una imagen de portada/,
    })
    expect(dropzone).toHaveClass('border-border-subtle')
    fireEvent.dragOver(dropzone)
    expect(dropzone).toHaveClass('border-accent-primary')
    fireEvent.dragLeave(dropzone)
    expect(dropzone).toHaveClass('border-border-subtle')
  })

  it('con cover elegida muestra la imagen y permite quitarla', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderPicker({ value: '/images/generated-1.png', onChange })

    const cover = screen.getByRole('img', { name: 'Imagen de portada' })
    expect(cover).toHaveAttribute('src', expect.stringContaining('generated-1.png'))
    expect(screen.queryByRole('button', { name: /Añade una imagen de portada/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Quitar imagen de portada' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('la dropzone mide 180h en desktop y baja a 120h en mobile (P9L6xs)', () => {
    renderPicker()
    expect(screen.getByRole('button', { name: /Añade una imagen de portada/ }))
      .toHaveClass('h-[180px]', 'max-md:h-[120px]')
  })

  it('el dialog de galería es modal (aria-modal) y mueve el foco a su primer control (A-004/AA-005)', async () => {
    const user = userEvent.setup()
    renderPicker()

    await user.click(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))
    const dialog = screen.getByRole('dialog', { name: 'Elige una imagen de portada' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(within(dialog).getByRole('button', { name: 'Usar la portada generated-1.png' })).toHaveFocus()
  })

  it('Tab cicla dentro del dialog (focus trap): desde el último vuelve al primero', async () => {
    const user = userEvent.setup()
    renderPicker()

    await user.click(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))
    const dialog = screen.getByRole('dialog', { name: 'Elige una imagen de portada' })
    const first = within(dialog).getByRole('button', { name: 'Usar la portada generated-1.png' })
    const last = within(dialog).getByRole('button', { name: 'Usar la portada generated-3.png' })

    last.focus()
    await user.tab()
    expect(first).toHaveFocus()

    await user.tab({ shift: true })
    expect(last).toHaveFocus()
  })

  it('Escape cierra el dialog y devuelve el foco al disparador', async () => {
    const user = userEvent.setup()
    renderPicker()

    const trigger = screen.getByRole('button', { name: 'Elegir de la biblioteca' })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
