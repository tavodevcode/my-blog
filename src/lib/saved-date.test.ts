import { describe, expect, it } from 'vitest'
import { formatEditedLabel, formatSavedLabel, relativeDayLabel } from './saved-date'

// `now` fijo: los tramos relativos no dependen del día en que corra la suite.
const NOW = new Date('2026-06-12T10:00:00Z')

describe('formatSavedLabel', () => {
  it('el mismo día (UTC) es "Saved today"', () => {
    expect(formatSavedLabel('2026-06-12T00:30:00Z', NOW)).toBe('Saved today')
    expect(formatSavedLabel('2026-06-12T09:59:00Z', NOW)).toBe('Saved today')
  })

  it('el día anterior es "Saved yesterday" aunque hayan pasado menos de 24h', () => {
    expect(formatSavedLabel('2026-06-11T23:00:00Z', NOW)).toBe('Saved yesterday')
  })

  it('de 2 a 6 días de calendario es "Saved N days ago"', () => {
    expect(formatSavedLabel('2026-06-10T10:00:00Z', NOW)).toBe('Saved 2 days ago')
    expect(formatSavedLabel('2026-06-06T10:00:00Z', NOW)).toBe('Saved 6 days ago')
  })

  it('de 7 a 13 días es "Saved last week"', () => {
    expect(formatSavedLabel('2026-06-05T10:00:00Z', NOW)).toBe('Saved last week')
    expect(formatSavedLabel('2026-05-30T10:00:00Z', NOW)).toBe('Saved last week')
  })

  it('de 14 días en adelante cae a la fecha corta "Saved Mmm D"', () => {
    expect(formatSavedLabel('2026-05-29T10:00:00Z', NOW)).toBe('Saved May 29')
    expect(formatSavedLabel('2025-12-24T10:00:00Z', NOW)).toBe('Saved Dec 24')
  })

  it('una fecha futura (reloj desincronizado) no rompe: "Saved today"', () => {
    expect(formatSavedLabel('2026-06-13T10:00:00Z', NOW)).toBe('Saved today')
  })
})

describe('relativeDayLabel', () => {
  it('expone el núcleo relativo sin prefijo, con el mismo corte por días UTC', () => {
    expect(relativeDayLabel('2026-06-12T01:00:00Z', NOW)).toBe('today')
    expect(relativeDayLabel('2026-06-11T23:00:00Z', NOW)).toBe('yesterday')
    expect(relativeDayLabel('2026-06-08T10:00:00Z', NOW)).toBe('4 days ago')
    expect(relativeDayLabel('2026-06-01T10:00:00Z', NOW)).toBe('last week')
    expect(relativeDayLabel('2026-05-20T10:00:00Z', NOW)).toBe('May 20')
  })
})

describe('formatEditedLabel', () => {
  it('prefija "edited" para la meta de drafts del dashboard (frame Vspox)', () => {
    expect(formatEditedLabel('2026-06-12T09:00:00Z', NOW)).toBe('edited today')
    expect(formatEditedLabel('2026-06-11T22:00:00Z', NOW)).toBe('edited yesterday')
    expect(formatEditedLabel('2026-05-25T10:00:00Z', NOW)).toBe('edited May 25')
  })
})
