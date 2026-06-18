import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'

import { searchSummaryLine } from './search-summary'
import type { SearchCounts, SearchTranslator } from './search-summary'
import type { CardsTranslator } from './saved-date'
import esMessages from '../../messages/es.json'
import enMessages from '../../messages/en.json'

// i18n (feature 57): el texto sale de mensajes ICU (`states.search` para el
// patrón/verbo, `cards` para los plurales de cada parte). Traductores REALES
// (createTranslator) para validar de paso plurales y gramática; es por defecto
// + en para el contraste.
function translators (locale: 'es' | 'en'): { t: SearchTranslator, tCards: CardsTranslator } {
  const messages = locale === 'es' ? esMessages : enMessages
  const search = createTranslator({ locale, messages, namespace: 'states.search' })
  const cards = createTranslator({ locale, messages, namespace: 'cards' })
  return {
    t: (key, values) => search(key as Parameters<typeof search>[0], values),
    tCards: (key, values) => cards(key as Parameters<typeof cards>[0], values),
  }
}

const es = translators('es')
const en = translators('en')

function line (query: string, counts: SearchCounts, loc: typeof es = es): string {
  return searchSummaryLine(query, counts, loc.t, loc.tCards)
}

describe('searchSummaryLine (es)', () => {
  it('compone las tres partes con plurales y la query citada', () => {
    expect(line('lighthouse', { stories: 8, authors: 2, topics: 1 })).toBe(
      '8 historias · 2 autores · 1 tema coinciden con «lighthouse»'
    )
  })

  it('omite las partes sin resultados', () => {
    expect(line('mapas', { stories: 2, authors: 0, topics: 0 })).toBe(
      '2 historias coinciden con «mapas»'
    )
    expect(line('maya', { stories: 0, authors: 1, topics: 3 })).toBe(
      '1 autor · 3 temas coinciden con «maya»'
    )
  })

  it('usa singular cuando hay un único resultado en una sola parte', () => {
    expect(line('poetry', { stories: 0, authors: 0, topics: 1 })).toBe(
      '1 tema coincide con «poetry»'
    )
    expect(line('rio', { stories: 1, authors: 0, topics: 0 })).toBe(
      '1 historia coincide con «rio»'
    )
  })

  it('sin resultados en nada: "Nada coincide … — todavía"', () => {
    expect(line('porcupines in love', { stories: 0, authors: 0, topics: 0 })).toBe(
      'Nada coincide con «porcupines in love» — todavía'
    )
  })

  it('sin query invita a buscar', () => {
    expect(line('', { stories: 0, authors: 0, topics: 0 })).toBe(
      'Busca historias, autores y temas en gusblog.'
    )
  })
})

describe('searchSummaryLine (en)', () => {
  it('mantiene la salida en inglés cuando el locale es en', () => {
    expect(line('lighthouse', { stories: 8, authors: 2, topics: 1 }, en)).toBe(
      '8 stories · 2 authors · 1 topic match “lighthouse”'
    )
  })

  it('singular en inglés con un único resultado', () => {
    expect(line('rio', { stories: 1, authors: 0, topics: 0 }, en)).toBe(
      '1 story matches “rio”'
    )
  })

  it('sin resultados en inglés', () => {
    expect(line('porcupines in love', { stories: 0, authors: 0, topics: 0 }, en)).toBe(
      'Nothing matches “porcupines in love” — yet'
    )
  })
})
