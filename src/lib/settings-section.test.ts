import { describe, expect, it } from 'vitest'
import { parseSettingsSection } from './settings-section'

describe('parseSettingsSection', () => {
  it('sin searchParam devuelve la sección por defecto (profile)', () => {
    expect(parseSettingsSection(undefined)).toBe('profile')
  })

  it('?section=account devuelve account', () => {
    expect(parseSettingsSection('account')).toBe('account')
  })

  it('valores desconocidos caen en profile (sin secciones fantasma)', () => {
    expect(parseSettingsSection('notifications')).toBe('profile')
    expect(parseSettingsSection('newsletter')).toBe('profile')
    expect(parseSettingsSection('')).toBe('profile')
  })

  it('con array (param repetido) usa el primer valor', () => {
    expect(parseSettingsSection(['account', 'profile'])).toBe('account')
  })
})
