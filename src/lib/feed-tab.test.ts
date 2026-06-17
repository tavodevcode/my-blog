import { describe, expect, it } from 'vitest'

import { parseFeedTab } from './feed-tab'

describe('parseFeedTab', () => {
  it('reconoce popular y following', () => {
    expect(parseFeedTab('popular')).toBe('popular')
    expect(parseFeedTab('following')).toBe('following')
  })

  it('cae a latest por defecto (sin param, valor desconocido o "latest" explícito)', () => {
    expect(parseFeedTab(undefined)).toBe('latest')
    expect(parseFeedTab('latest')).toBe('latest')
    expect(parseFeedTab('audio')).toBe('latest')
    expect(parseFeedTab('')).toBe('latest')
  })

  it('toma el primer valor si el param llega repetido (string[])', () => {
    expect(parseFeedTab(['popular', 'latest'])).toBe('popular')
    expect(parseFeedTab([])).toBe('latest')
  })
})
