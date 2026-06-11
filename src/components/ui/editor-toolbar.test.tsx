import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { EditorToolbar } from './editor-toolbar'

describe('EditorToolbar', () => {
  it('es decorativa: aria-hidden y sin botones clickeables', () => {
    const { container } = render(<EditorToolbar />)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('renderiza los 8 iconos del diseño y los 2 separadores', () => {
    const { container } = render(<EditorToolbar />)
    expect(container.querySelectorAll('svg')).toHaveLength(8)
    expect(container.querySelectorAll('span.bg-border-subtle')).toHaveLength(2)
  })

  it('mantiene el estilo del pill de Mkyd0: surface-card, radius-full y sombra', () => {
    const { container } = render(<EditorToolbar />)
    const pill = container.firstElementChild
    expect(pill).toHaveClass('bg-surface-card', 'rounded-full', 'shadow-featured')
  })
})
