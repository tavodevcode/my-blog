import { describe, expect, it } from 'vitest'
import { formatPostDate } from './format-date'

describe('formatPostDate', () => {
  it('formatea un timestamptz ISO como "Jun 4" (en-US, mes corto)', () => {
    expect(formatPostDate('2026-06-04T09:00:00Z')).toBe('Jun 4')
  })

  it('usa UTC: una medianoche UTC no retrocede de día en otras zonas', () => {
    expect(formatPostDate('2026-01-05T00:00:00Z')).toBe('Jan 5')
  })
})
