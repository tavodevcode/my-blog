import { describe, expect, it } from 'vitest'
import { formatMonthYear, formatPostDate } from './format-date'

// i18n (feature 57): los formatters dejan de hardcodear 'en-US'; el locale lo
// pasa quien llama. Verificamos AMBOS locales para que el día/mes no baile y
// para fijar la salida en español ("4 jun" / "marzo de 2024").

describe('formatPostDate', () => {
  it('en: formatea un timestamptz ISO como "Jun 4" (mes corto)', () => {
    expect(formatPostDate('2026-06-04T09:00:00Z', 'en')).toBe('Jun 4')
  })

  it('es: formatea el mismo ISO como "4 jun"', () => {
    expect(formatPostDate('2026-06-04T09:00:00Z', 'es')).toBe('4 jun')
  })

  it('usa UTC: una medianoche UTC no retrocede de día en otras zonas', () => {
    expect(formatPostDate('2026-01-05T00:00:00Z', 'en')).toBe('Jan 5')
    expect(formatPostDate('2026-01-05T00:00:00Z', 'es')).toBe('5 ene')
  })

  it('con withYear formatea "Jun 8, 2026" / "8 jun 2026" (byline del Article Reader)', () => {
    expect(formatPostDate('2026-06-08T09:00:00Z', 'en', { withYear: true })).toBe('Jun 8, 2026')
    expect(formatPostDate('2026-06-08T09:00:00Z', 'es', { withYear: true })).toBe('8 jun 2026')
  })

  it('withYear también respeta UTC en medianoches de fin de año', () => {
    expect(formatPostDate('2026-01-01T00:00:00Z', 'en', { withYear: true })).toBe('Jan 1, 2026')
  })
})

describe('formatMonthYear', () => {
  it('en: formatea created_at como "March 2024" (About Card del perfil)', () => {
    expect(formatMonthYear('2024-03-12T10:30:00Z', 'en')).toBe('March 2024')
  })

  it('es: formatea el mismo ISO como "marzo de 2024"', () => {
    expect(formatMonthYear('2024-03-12T10:30:00Z', 'es')).toBe('marzo de 2024')
  })

  it('usa UTC: la medianoche del 1 de enero no retrocede de mes ni de año', () => {
    expect(formatMonthYear('2026-01-01T00:00:00Z', 'en')).toBe('January 2026')
  })
})
