import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import StyleguidePage from './page'

// El showcase de TopNav usa usePathname (client hook) bajo el capó.
vi.mock('next/navigation', () => ({
  usePathname: () => '/styleguide',
}))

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

    // Tag Pill (n2Hj0) + tone featured del Featured Card de Home (OCTnb)
    expect(within(list).getByText('Design')).toHaveClass('bg-accent-secondary')
    expect(within(list).getByText('Featured')).toHaveClass('bg-accent-primary')

    // Avatar (fT0hS): base 36 y meta 28
    expect(within(list).getByRole('img', { name: 'Avatar 36px' })).toHaveAttribute('width', '36')
    expect(within(list).getByRole('img', { name: 'Avatar 28px' })).toHaveAttribute('width', '28')

    // Nav Link (Kfqg1 / tGju3): el activo lleva aria-current
    expect(within(list).getByRole('link', { name: 'Stories' })).toHaveAttribute('aria-current', 'page')
    expect(within(list).getByRole('link', { name: 'Topics' })).not.toHaveAttribute('aria-current')
  })

  it('muestra la sección Top Nav con ambos estados (sin sesión y con sesión)', () => {
    render(<StyleguidePage />)
    expect(screen.getByRole('heading', { level: 2, name: 'Top Nav' })).toBeInTheDocument()

    const signedOut = screen.getByTestId('topnav-signed-out')
    expect(within(signedOut).getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(within(signedOut).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin')
    expect(within(signedOut).getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/signup')

    const signedIn = screen.getByTestId('topnav-signed-in')
    expect(within(signedIn).getByRole('link', { name: 'Write' })).toHaveAttribute('href', '/write')
    expect(within(signedIn).getByRole('img', { name: 'Margaret Finch' })).toBeInTheDocument()

    // currentPath='/' fuerza Stories activo en ambos showcases, como en wcsxw
    expect(within(signedIn).getByRole('link', { name: 'Stories' })).toHaveAttribute('aria-current', 'page')
  })

  it('muestra la sección Footer con sus links y copyright', () => {
    render(<StyleguidePage />)
    expect(screen.getByRole('heading', { level: 2, name: 'Footer' })).toBeInTheDocument()
    const showcase = screen.getByTestId('footer-showcase')
    expect(within(showcase).getByRole('contentinfo')).toBeInTheDocument()
    expect(within(showcase).getByRole('navigation', { name: 'Footer' })).toBeInTheDocument()
    expect(within(showcase).getByText('© 2026 gusblog')).toBeInTheDocument()
  })
})
