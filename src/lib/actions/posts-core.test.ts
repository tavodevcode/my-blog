import { describe, expect, it } from 'vitest'

import {
  INVALID_PUBLISH_DATE_MESSAGE,
  PUBLISH_AT_PAST_TOLERANCE_MS,
  resolvePublishAt,
} from './posts-core'

// Feature 41 (scheduled_publish): resolvePublishAt traduce la "Publish date"
// del editor (input datetime-local, hora local sin zona) al timestamp ISO que
// se persiste en posts.published_at. Pura y determinista: el `now` se inyecta.

describe('resolvePublishAt', () => {
  // now fijo: 2026-06-16T12:00:00Z
  const now = Date.parse('2026-06-16T12:00:00.000Z')

  it('vacío → publica ya (now())', () => {
    const result = resolvePublishAt('', now)
    expect(result).toEqual({ ok: true, publishedAt: new Date(now).toISOString() })
  })

  it('solo espacios → publica ya (now())', () => {
    const result = resolvePublishAt('   ', now)
    expect(result).toEqual({ ok: true, publishedAt: new Date(now).toISOString() })
  })

  it('fecha futura → programa para esa fecha (post programado)', () => {
    // Hora UTC explícita para no depender de la zona del runner de tests.
    const result = resolvePublishAt('2026-09-01T14:30:00.000Z', now)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.publishedAt).toBe('2026-09-01T14:30:00.000Z')
      expect(Date.parse(result.publishedAt)).toBeGreaterThan(now)
    }
  })

  it('fecha claramente pasada → publica ya (now()), no la fecha pasada', () => {
    const result = resolvePublishAt('2020-01-01T00:00:00.000Z', now)
    expect(result).toEqual({ ok: true, publishedAt: new Date(now).toISOString() })
  })

  it('fecha dentro del margen de tolerancia hacia el pasado → publica ya', () => {
    const justInThePast = new Date(now - PUBLISH_AT_PAST_TOLERANCE_MS / 2).toISOString()
    const result = resolvePublishAt(justInThePast, now)
    expect(result).toEqual({ ok: true, publishedAt: new Date(now).toISOString() })
  })

  it('fecha justo después del margen de tolerancia → se programa (futura)', () => {
    const justBeyondTolerance = new Date(now + PUBLISH_AT_PAST_TOLERANCE_MS + 1000).toISOString()
    const result = resolvePublishAt(justBeyondTolerance, now)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(Date.parse(result.publishedAt)).toBeGreaterThan(now)
    }
  })

  it('fecha no parseable → error claro, sin publishedAt', () => {
    const result = resolvePublishAt('not-a-date', now)
    expect(result).toEqual({ ok: false, error: INVALID_PUBLISH_DATE_MESSAGE })
  })

  it('cae a Date.now() cuando no se inyecta now (vacío publica ~ahora)', () => {
    const before = Date.now()
    const result = resolvePublishAt('')
    const after = Date.now()
    expect(result.ok).toBe(true)
    if (result.ok) {
      const at = Date.parse(result.publishedAt)
      expect(at).toBeGreaterThanOrEqual(before)
      expect(at).toBeLessThanOrEqual(after)
    }
  })
})
