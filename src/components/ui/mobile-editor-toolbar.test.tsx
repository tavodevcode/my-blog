import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { renderWithIntl } from '@/test/render-intl'
import { MobileEditorToolbar } from './mobile-editor-toolbar'

describe('MobileEditorToolbar', () => {
  it('es funcional (f39): cada icono es un botón con aria-label, como el toolbar desktop', () => {
    const { container } = renderWithIntl(<MobileEditorToolbar onCommand={() => {}} />)
    expect(container.firstElementChild).not.toHaveAttribute('aria-hidden')
    expect(screen.getAllByRole('button')).toHaveLength(8)
  })

  it('es una barra inferior fija solo-mobile con fill surface-card (frame P9L6xs)', () => {
    const { container } = renderWithIntl(<MobileEditorToolbar onCommand={() => {}} />)
    const bar = container.firstElementChild
    expect(bar).toHaveClass('fixed', 'bottom-0', 'bg-surface-card', 'md:hidden', 'justify-between')
  })

  it('renderiza los 8 iconos del frame a 19px en botones text-secondary y la regla wavy superior', () => {
    const { container } = renderWithIntl(<MobileEditorToolbar onCommand={() => {}} />)
    const icons = container.querySelectorAll('svg.lucide')
    expect(icons).toHaveLength(8)
    for (const icon of icons) {
      expect(icon).toHaveClass('h-[19px]', 'w-[19px]')
    }
    // El color text-secondary vive en el botón que envuelve cada icono (f39).
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveClass('text-text-secondary')
    }
    // La regla wavy es el svg no-lucide pegado al borde superior.
    const rule = container.querySelector('svg:not(.lucide)')
    expect(rule).toHaveClass('top-0')
  })

  it('llama onCommand con el comando del botón pulsado (Negrita → bold)', async () => {
    const onCommand = vi.fn()
    const user = userEvent.setup()
    renderWithIntl(<MobileEditorToolbar onCommand={onCommand} />)
    await user.click(screen.getByRole('button', { name: 'Negrita' }))
    expect(onCommand).toHaveBeenCalledTimes(1)
    expect(onCommand).toHaveBeenCalledWith('bold')
  })

  it('cada icono mapea a su MarkdownCommand (mismo orden y decisión Underline→Inline code que desktop)', async () => {
    const onCommand = vi.fn()
    const user = userEvent.setup()
    renderWithIntl(<MobileEditorToolbar onCommand={onCommand} />)
    const cases: Array<[string, string]> = [
      ['Cursiva', 'italic'],
      ['Código en línea', 'codeInline'],
      ['Insertar enlace', 'link'],
      ['Cita', 'quote'],
      ['Lista con viñetas', 'list'],
      ['Insertar imagen', 'image'],
      ['Bloque de código', 'codeBlock'],
    ]
    for (const [label, command] of cases) {
      await user.click(screen.getByRole('button', { name: label }))
      expect(onCommand).toHaveBeenLastCalledWith(command)
    }
  })
})
