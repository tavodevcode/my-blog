import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { EditorToolbar } from './editor-toolbar'

describe('EditorToolbar', () => {
  it('es funcional (f39): cada icono es un botón con aria-label, sin aria-hidden en el pill', () => {
    const { container } = render(<EditorToolbar onCommand={() => {}} />)
    expect(container.firstElementChild).not.toHaveAttribute('aria-hidden')
    expect(screen.getAllByRole('button')).toHaveLength(8)
  })

  it('renderiza los 8 iconos del diseño y los 2 separadores', () => {
    const { container } = render(<EditorToolbar onCommand={() => {}} />)
    expect(container.querySelectorAll('svg')).toHaveLength(8)
    expect(container.querySelectorAll('span.bg-border-subtle')).toHaveLength(2)
  })

  it('mantiene el estilo del pill de Mkyd0: surface-card, radius-full y sombra', () => {
    const { container } = render(<EditorToolbar onCommand={() => {}} />)
    const pill = container.firstElementChild
    expect(pill).toHaveClass('bg-surface-card', 'rounded-full', 'shadow-featured')
  })

  it('acepta className del consumidor (max-md:hidden en /write: el mobile usa la M Toolbar)', () => {
    const { container } = render(<EditorToolbar onCommand={() => {}} className='max-md:hidden' />)
    expect(container.firstElementChild).toHaveClass('max-md:hidden', 'rounded-full')
  })

  it('llama onCommand con el comando del botón pulsado (Bold → bold)', async () => {
    const onCommand = vi.fn()
    const user = userEvent.setup()
    render(<EditorToolbar onCommand={onCommand} />)
    await user.click(screen.getByRole('button', { name: 'Bold' }))
    expect(onCommand).toHaveBeenCalledTimes(1)
    expect(onCommand).toHaveBeenCalledWith('bold')
  })

  it('cada icono mapea a su MarkdownCommand (decisión Underline→Inline code)', async () => {
    const onCommand = vi.fn()
    const user = userEvent.setup()
    render(<EditorToolbar onCommand={onCommand} />)
    const cases: Array<[string, string]> = [
      ['Italic', 'italic'],
      ['Inline code', 'codeInline'],
      ['Insert link', 'link'],
      ['Quote', 'quote'],
      ['Bulleted list', 'list'],
      ['Insert image', 'image'],
      ['Code block', 'codeBlock'],
    ]
    for (const [label, command] of cases) {
      await user.click(screen.getByRole('button', { name: label }))
      expect(onCommand).toHaveBeenLastCalledWith(command)
    }
  })
})
