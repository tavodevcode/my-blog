import { describe, expect, it } from 'vitest'
import {
  normalizeTheme,
  serializeThemeCookie,
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
} from './theme'

describe('normalizeTheme', () => {
  it('acepta "light" y "dark" tal cual', () => {
    expect(normalizeTheme('light')).toBe('light')
    expect(normalizeTheme('dark')).toBe('dark')
  })

  it('devuelve null para valores ausentes o inválidos (seguir al sistema)', () => {
    expect(normalizeTheme(null)).toBeNull()
    expect(normalizeTheme(undefined)).toBeNull()
    expect(normalizeTheme('')).toBeNull()
    expect(normalizeTheme('DARK')).toBeNull()
    expect(normalizeTheme('sepia')).toBeNull()
  })
})

describe('serializeThemeCookie', () => {
  it('escribe la cookie theme con path raíz, max-age de ~1 año y SameSite=Lax', () => {
    const cookie = serializeThemeCookie('dark')
    expect(cookie).toContain(`${THEME_COOKIE}=dark`)
    expect(cookie).toContain('path=/')
    expect(cookie).toContain(`max-age=${THEME_COOKIE_MAX_AGE}`)
    expect(cookie).toContain('SameSite=Lax')
  })

  it('refleja el tema pasado', () => {
    expect(serializeThemeCookie('light')).toContain(`${THEME_COOKIE}=light`)
  })

  it('el max-age es de aproximadamente un año', () => {
    expect(THEME_COOKIE_MAX_AGE).toBe(60 * 60 * 24 * 365)
  })
})
