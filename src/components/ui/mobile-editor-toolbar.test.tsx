import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MobileEditorToolbar } from './mobile-editor-toolbar'

describe('MobileEditorToolbar', () => {
  it('es decorativa (aria-hidden) y sin botones clickeables, como el toolbar desktop', () => {
    const { container } = render(<MobileEditorToolbar />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('es una barra inferior fija solo-mobile con fill surface-card (frame P9L6xs)', () => {
    const { container } = render(<MobileEditorToolbar />)
    const bar = container.firstElementChild
    expect(bar).toHaveClass('fixed', 'bottom-0', 'bg-surface-card', 'md:hidden', 'justify-between')
  })

  it('renderiza los 8 iconos del frame a 19px text-secondary y la regla wavy superior', () => {
    const { container } = render(<MobileEditorToolbar />)
    const icons = container.querySelectorAll('svg.lucide')
    expect(icons).toHaveLength(8)
    for (const icon of icons) {
      expect(icon).toHaveClass('h-[19px]', 'w-[19px]', 'text-text-secondary')
    }
    // La regla wavy es el svg no-lucide pegado al borde superior.
    const rule = container.querySelector('svg:not(.lucide)')
    expect(rule).toHaveClass('top-0')
  })
})
