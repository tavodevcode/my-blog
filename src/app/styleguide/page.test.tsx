import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StyleguidePage from './page'

// Los 9 tokens de color del .pen (docs/design-map.md, verificados en
// progress/explore_design_tokens.md). Se listan aquí a mano para que el test
// falle si la página pierde u olvida alguno.
const COLOR_TOKEN_NAMES = [
  'accent-primary',
  'accent-secondary',
  'surface-primary',
  'surface-card',
  'surface-secondary',
  'text-primary',
  'text-secondary',
  'text-muted',
  'border-subtle',
]

const RADIUS_TOKEN_NAMES = ['radius-md', 'radius-lg', 'radius-xl', 'radius-full']

const FONT_TOKENS = [
  { name: 'font-heading', family: 'Playfair Display' },
  { name: 'font-body', family: 'Inter' },
  { name: 'font-caption', family: 'Geist' },
]

describe('/styleguide', () => {
  it('renderiza un swatch por cada uno de los 9 tokens de color', () => {
    render(<StyleguidePage />)
    const list = screen.getByRole('list', { name: /color tokens/i })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(COLOR_TOKEN_NAMES.length)
    for (const name of COLOR_TOKEN_NAMES) {
      expect(within(list).getByText(name)).toBeInTheDocument()
      expect(screen.getByTestId(`swatch-${name}`)).toHaveClass(`bg-${name}`)
    }
  })

  it('renderiza una muestra por cada uno de los 4 tokens de radio', () => {
    render(<StyleguidePage />)
    const list = screen.getByRole('list', { name: /radius tokens/i })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(RADIUS_TOKEN_NAMES.length)
    for (const name of RADIUS_TOKEN_NAMES) {
      expect(within(list).getByText(name)).toBeInTheDocument()
    }
  })

  it('renderiza una muestra por cada fuente con su clase de token aplicada', () => {
    render(<StyleguidePage />)
    const list = screen.getByRole('list', { name: /font tokens/i })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(FONT_TOKENS.length)
    for (const token of FONT_TOKENS) {
      const label = within(list).getByText(`${token.name} — ${token.family}`)
      const item = label.closest('li')
      expect(item).not.toBeNull()
      const sample = within(item as HTMLElement).getByText(/quick brown fox/i)
      expect(sample).toHaveClass(token.name)
    }
  })

  it('el título principal usa la fuente heading (Playfair Display)', () => {
    render(<StyleguidePage />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Styleguide' })
    expect(heading).toHaveClass('font-heading')
  })

  it('muestra la sección Componentes con Button (2 variantes), TagPill, Avatar y NavLink', () => {
    render(<StyleguidePage />)
    expect(screen.getByRole('heading', { level: 2, name: 'Componentes' })).toBeInTheDocument()
    const list = screen.getByRole('list', { name: /core components/i })

    // Button: ambas variantes del frame Components (EyXGJ / jMLFa)
    expect(within(list).getByRole('button', { name: 'Start writing' })).toHaveClass('bg-accent-primary')
    expect(within(list).getByRole('button', { name: 'Read more' })).toHaveClass('bg-surface-card')

    // Tag Pill (n2Hj0)
    expect(within(list).getByText('Design')).toHaveClass('bg-accent-secondary')

    // Avatar (fT0hS): base 36 y meta 28
    expect(within(list).getByRole('img', { name: 'Avatar 36px' })).toHaveAttribute('width', '36')
    expect(within(list).getByRole('img', { name: 'Avatar 28px' })).toHaveAttribute('width', '28')

    // Nav Link (Kfqg1 / tGju3): el activo lleva aria-current
    expect(within(list).getByRole('link', { name: 'Stories' })).toHaveAttribute('aria-current', 'page')
    expect(within(list).getByRole('link', { name: 'Topics' })).not.toHaveAttribute('aria-current')
  })
})
