import { describe, expect, it } from 'vitest'

import { searchSummaryLine } from './search-summary'

describe('searchSummaryLine', () => {
  it('compone las tres partes con plurales y la query citada', () => {
    expect(
      searchSummaryLine('lighthouse', { stories: 8, authors: 2, topics: 1 })
    ).toBe('8 stories · 2 authors · 1 topic match “lighthouse”')
  })

  it('omite las partes sin resultados', () => {
    expect(
      searchSummaryLine('mapas', { stories: 2, authors: 0, topics: 0 })
    ).toBe('2 stories match “mapas”')
    expect(
      searchSummaryLine('maya', { stories: 0, authors: 1, topics: 3 })
    ).toBe('1 author · 3 topics match “maya”')
  })

  it('usa singular y el verbo "matches" cuando hay un único resultado', () => {
    expect(
      searchSummaryLine('poetry', { stories: 0, authors: 0, topics: 1 })
    ).toBe('1 topic matches “poetry”')
    expect(
      searchSummaryLine('rio', { stories: 1, authors: 0, topics: 0 })
    ).toBe('1 story matches “rio”')
  })

  it('sin resultados en nada: "Nothing matches … — yet"', () => {
    expect(
      searchSummaryLine('porcupines in love', { stories: 0, authors: 0, topics: 0 })
    ).toBe('Nothing matches “porcupines in love” — yet')
  })

  it('sin query invita a buscar', () => {
    expect(searchSummaryLine('', { stories: 0, authors: 0, topics: 0 })).toBe(
      'Search stories, authors and topics across gusblog.'
    )
  })
})
