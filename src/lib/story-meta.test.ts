import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { writerStoryMeta } from './story-meta'
import type { CardsTranslator } from './saved-date'
import esMessages from '../../messages/es.json'
import enMessages from '../../messages/en.json'
import type { WriterStory } from './queries/get-writer-stories'

// i18n (feature 57): la meta de fila se arma con mensajes ICU del namespace
// `cards`. Traductor REAL (createTranslator) para validar de paso plurales y
// separadores; `now` fijo. es por defecto + un caso en para el contraste.
const NOW = new Date('2026-06-12T10:00:00Z')

function cardsTranslator (locale: 'es' | 'en'): CardsTranslator {
  const messages = locale === 'es' ? esMessages : enMessages
  const t = createTranslator({ locale, messages, namespace: 'cards' })
  return (key, values) => t(key as Parameters<typeof t>[0], values)
}

const tEs = cardsTranslator('es')
const tEn = cardsTranslator('en')

function makeStory (overrides: Partial<WriterStory>): WriterStory {
  return {
    id: 'story-1',
    title: 'Una historia',
    slug: 'una-historia',
    status: 'published',
    published_at: '2026-06-06T09:00:00Z',
    updated_at: '2026-06-06T09:00:00Z',
    content: 'palabra '.repeat(412),
    archived_at: null,
    claps: 12,
    bookmarks: 3,
    ...overrides,
  }
}

describe('writerStoryMeta (es)', () => {
  it('published: fecha + aplausos + guardados reales con separador del frame', () => {
    expect(writerStoryMeta(makeStory({}), tEs, 'es', NOW)).toBe('Publicada · 6 jun · 12 aplausos · 3 guardados')
  })

  it('published con counts 1 va en singular', () => {
    expect(writerStoryMeta(makeStory({ claps: 1, bookmarks: 1 }), tEs, 'es', NOW)).toBe(
      'Publicada · 6 jun · 1 aplauso · 1 guardado'
    )
  })

  it('published sin fecha omite el tramo de fecha', () => {
    expect(writerStoryMeta(makeStory({ published_at: null }), tEs, 'es', NOW)).toBe(
      'Publicada · 12 aplausos · 3 guardados'
    )
  })

  it('draft: editado relativo + palabras + min de lectura calculados del content', () => {
    const draft = makeStory({
      status: 'draft',
      published_at: null,
      updated_at: '2026-06-11T22:00:00Z',
    })
    // 412 palabras a 220 wpm → ~2 min.
    expect(writerStoryMeta(draft, tEs, 'es', NOW)).toBe('Borrador · editado ayer · 412 palabras · ~2 min de lectura')
  })

  it('draft de 1 palabra va en singular y nunca baja de ~1 min', () => {
    const draft = makeStory({
      status: 'draft',
      published_at: null,
      updated_at: '2026-06-12T09:00:00Z',
      content: 'palabra',
    })
    expect(writerStoryMeta(draft, tEs, 'es', NOW)).toBe('Borrador · editado hoy · 1 palabra · ~1 min de lectura')
  })
})

describe('writerStoryMeta (en)', () => {
  it('mantiene la salida en inglés cuando el locale es en', () => {
    expect(writerStoryMeta(makeStory({}), tEn, 'en', NOW)).toBe('Published · Jun 6 · 12 claps · 3 bookmarks')
  })

  it('draft en inglés en singular', () => {
    const draft = makeStory({
      status: 'draft',
      published_at: null,
      updated_at: '2026-06-12T09:00:00Z',
      content: 'word',
    })
    expect(writerStoryMeta(draft, tEn, 'en', NOW)).toBe('Draft · edited today · 1 word · ~1 min read')
  })
})
