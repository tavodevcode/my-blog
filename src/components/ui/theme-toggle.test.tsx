import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { ThemeToggle } from './theme-toggle'

describe('ThemeToggle', () => {
  beforeEach(() => {
    // Estado limpio: sin cookie y sistema en light.
    document.cookie = 'theme=; path=/; max-age=0'
    document.documentElement.removeAttribute('data-theme')
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })

  afterEach(() => {
    document.cookie = 'theme=; path=/; max-age=0'
    document.documentElement.removeAttribute('data-theme')
    vi.unstubAllGlobals()
  })

  it('renderiza un switch accesible con aria-label', () => {
    renderWithIntl(<ThemeToggle />)
    expect(screen.getByRole('switch', { name: 'Cambiar el modo oscuro' })).toBeInTheDocument()
  })

  it('el knob usa la sombra suave del .pen (token), no la crayon dura', () => {
    // Fidelidad f36: el knob del toggle (ViYCa/LWLVD) lleva una sombra suave
    // blur 3 offset (0,1) vía --shadow-toggle-knob, no `shadow-crayon`.
    const { container } = renderWithIntl(<ThemeToggle />)
    const knob = container.querySelector('span.rounded-full')
    expect(knob).not.toBeNull()
    expect(knob).toHaveClass('shadow-(--shadow-toggle-knob)')
    expect(knob).not.toHaveClass('shadow-crayon')
  })

  it('al click fija data-theme="dark" en <html>, escribe la cookie y marca aria-checked', async () => {
    const user = userEvent.setup()
    renderWithIntl(<ThemeToggle />)
    const toggle = screen.getByRole('switch')
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    await user.click(toggle)

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(document.cookie).toContain('theme=dark')
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })

  it('un segundo click vuelve a light (data-theme y cookie)', async () => {
    const user = userEvent.setup()
    renderWithIntl(<ThemeToggle />)
    const toggle = screen.getByRole('switch')

    await user.click(toggle)
    await user.click(toggle)

    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.cookie).toContain('theme=light')
    expect(toggle).toHaveAttribute('aria-checked', 'false')
  })

  it('inicializa desde la cookie existente (dark) sin tocar el sistema', async () => {
    document.cookie = 'theme=dark; path=/'
    renderWithIntl(<ThemeToggle />)
    const toggle = await screen.findByRole('switch')
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })

  it('sin cookie, sigue al sistema cuando prefiere dark', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    renderWithIntl(<ThemeToggle />)
    const toggle = await screen.findByRole('switch')
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })
})
