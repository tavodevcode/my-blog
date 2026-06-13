import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthIllustrationPanel } from './auth-illustration-panel'

const QUOTE = 'Write like nobody is scrolling.'
const CAPTION = 'A quiet corner for honest writing'

describe('AuthIllustrationPanel', () => {
  it('renderiza la cita y la caption recibidas por props', () => {
    render(<AuthIllustrationPanel quote={QUOTE} caption={CAPTION} />)
    expect(screen.getByText(QUOTE)).toHaveClass('font-heading', 'italic')
    expect(screen.getByText(CAPTION)).toHaveClass('font-caption', 'text-text-muted')
  })

  it('la story plate es decorativa (alt vacío) y va rotada con stroke crayon', () => {
    const { container } = render(<AuthIllustrationPanel quote={QUOTE} caption={CAPTION} />)
    const image = container.querySelector('img')
    expect(image).toHaveAttribute('alt', '')
    const plate = image?.parentElement
    expect(plate).toHaveClass('-rotate-2', 'border-crayon', 'shadow-crayon', 'h-[480px]', 'w-[440px]')
  })

  it('los 4 sparkles del frame son aria-hidden (no contaminan el árbol accesible)', () => {
    const { container } = render(<AuthIllustrationPanel quote={QUOTE} caption={CAPTION} />)
    const sparkles = container.querySelectorAll('svg.lucide-sparkle')
    expect(sparkles).toHaveLength(4)
    for (const sparkle of sparkles) {
      expect(sparkle).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('es un aside de 620 fijo (panel izquierdo del layout auth)', () => {
    render(<AuthIllustrationPanel quote={QUOTE} caption={CAPTION} />)
    expect(screen.getByRole('complementary')).toHaveClass('w-[620px]', 'shrink-0')
  })

  it('es solo-desktop: en <768px la ilustración es el AuthPlate del form (frames ksJo2…)', () => {
    render(<AuthIllustrationPanel quote={QUOTE} caption={CAPTION} />)
    expect(screen.getByRole('complementary')).toHaveClass('max-md:hidden')
  })
})
