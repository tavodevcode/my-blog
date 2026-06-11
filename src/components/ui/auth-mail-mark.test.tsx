import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthMailMark } from './auth-mail-mark'

// El Mail Mark es puramente decorativo (c7b1zI): todo va aria-hidden y el
// estado lo comunica el heading/subheading de la página. Se verifica la
// geometry del crayon circle a 64 con fill accent-secondary.

describe('AuthMailMark', () => {
  it('mide 64×64 (h-16 w-16) y centra su contenido', () => {
    const { container } = render(<AuthMailMark />)
    const mark = container.querySelector('[data-slot="mail-mark"]')
    expect(mark).not.toBeNull()
    expect(mark).toHaveClass('h-16', 'w-16', 'items-center', 'justify-center')
  })

  it('el crayon circle usa fill accent-secondary y stroke crayon', () => {
    const { container } = render(<AuthMailMark />)
    const path = container.querySelector('svg path')
    expect(path).toHaveClass('fill-accent-secondary', 'stroke-crayon')
  })

  it('todo el mark es decorativo: svgs ocultos a lectores de pantalla', () => {
    const { container } = render(<AuthMailMark />)
    const svgs = container.querySelectorAll('svg')
    expect(svgs.length).toBeGreaterThanOrEqual(2)
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
    })
  })
})
