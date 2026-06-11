import { describe, expect, it } from 'vitest'
import { formatPostDate } from './format-date'

describe('formatPostDate', () => {
  it('formatea un timestamptz ISO como "Jun 4" (en-US, mes corto)', () => {
    expect(formatPostDate('2026-06-04T09:00:00Z')).toBe('Jun 4')
  })

  it('usa UTC: una medianoche UTC no retrocede de día en otras zonas', () => {
    expect(formatPostDate('2026-01-05T00:00:00Z')).toBe('Jan 5')
  })

  it('con withYear formatea "Jun 8, 2026" (byline del Article Reader)', () => {
    expect(formatPostDate('2026-06-08T09:00:00Z', { withYear: true })).toBe('Jun 8, 2026')
  })

  it('withYear también respeta UTC en medianoches de fin de año', () => {
    expect(formatPostDate('2026-01-01T00:00:00Z', { withYear: true })).toBe('Jan 1, 2026')
  })
})
