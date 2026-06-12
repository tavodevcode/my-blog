import { describe, expect, it } from 'vitest'
import { readingTimeLabel, readingTimeMinutes, wordCount } from './reading-time'

function words (count: number): string {
  return Array.from({ length: count }, (_, i) => `palabra${i}`).join(' ')
}

describe('wordCount', () => {
  it('cuenta palabras separadas por cualquier whitespace', () => {
    expect(wordCount('uno dos  tres\ncuatro\t cinco')).toBe(5)
    expect(wordCount(words(412))).toBe(412)
  })

  it('contenido vacío o solo whitespace son 0 palabras', () => {
    expect(wordCount('')).toBe(0)
    expect(wordCount('   \n\n  ')).toBe(0)
  })
})

describe('readingTimeMinutes', () => {
  it('devuelve 1 minuto para un texto de hasta 220 palabras', () => {
    expect(readingTimeMinutes(words(220))).toBe(1)
    expect(readingTimeMinutes(words(50))).toBe(1)
  })

  it('redondea al minuto más cercano (440 palabras -> 2, 550 -> 3)', () => {
    expect(readingTimeMinutes(words(440))).toBe(2)
    expect(readingTimeMinutes(words(550))).toBe(3)
  })

  it('nunca devuelve menos de 1 minuto, ni con contenido vacío', () => {
    expect(readingTimeMinutes('')).toBe(1)
    expect(readingTimeMinutes('   \n\n  ')).toBe(1)
  })

  it('cuenta palabras separadas por cualquier whitespace (saltos de línea incluidos)', () => {
    const multiline = `${words(110)}\n\n${words(110)}\t${words(220)}`
    expect(readingTimeMinutes(multiline)).toBe(2)
  })
})

describe('readingTimeLabel', () => {
  it('formatea la etiqueta como en el diseño: "<n> min read"', () => {
    expect(readingTimeLabel(words(440))).toBe('2 min read')
    expect(readingTimeLabel('breve')).toBe('1 min read')
  })
})
