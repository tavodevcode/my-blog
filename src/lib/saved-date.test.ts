import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { formatEditedLabel, formatSavedLabel, relativeDayLabel, type CardsTranslator } from './saved-date'
import esMessages from '../../messages/es.json'
import enMessages from '../../messages/en.json'

// i18n (feature 57): las etiquetas relativas salen de mensajes ICU del
// namespace `cards`. Construimos un traductor REAL con createTranslator sobre
// los mensajes (es por defecto, en para el contraste) para validar de paso los
// plurales y el patrón "Guardado {when}". `now` fijo: los tramos no dependen
// del día en que corra la suite.
const NOW = new Date('2026-06-12T10:00:00Z')

// createTranslator devuelve un traductor con claves narrow; lo adaptamos a la
// firma laxa CardsTranslator (string key) que usan estas utils.
function cardsTranslator (locale: 'es' | 'en'): CardsTranslator {
  const messages = locale === 'es' ? esMessages : enMessages
  const t = createTranslator({ locale, messages, namespace: 'cards' })
  return (key, values) => t(key as Parameters<typeof t>[0], values)
}

const tEs = cardsTranslator('es')
const tEn = cardsTranslator('en')

describe('formatSavedLabel (es)', () => {
  it('el mismo día (UTC) es "Guardado hoy"', () => {
    expect(formatSavedLabel('2026-06-12T00:30:00Z', tEs, 'es', NOW)).toBe('Guardado hoy')
    expect(formatSavedLabel('2026-06-12T09:59:00Z', tEs, 'es', NOW)).toBe('Guardado hoy')
  })

  it('el día anterior es "Guardado ayer" aunque hayan pasado menos de 24h', () => {
    expect(formatSavedLabel('2026-06-11T23:00:00Z', tEs, 'es', NOW)).toBe('Guardado ayer')
  })

  it('de 2 a 6 días de calendario es "Guardado hace N días"', () => {
    expect(formatSavedLabel('2026-06-10T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado hace 2 días')
    expect(formatSavedLabel('2026-06-06T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado hace 6 días')
  })

  it('de 7 a 13 días es "Guardado la semana pasada"', () => {
    expect(formatSavedLabel('2026-06-05T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado la semana pasada')
    expect(formatSavedLabel('2026-05-30T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado la semana pasada')
  })

  it('de 14 días en adelante cae a la fecha corta localizada "Guardado D mmm"', () => {
    expect(formatSavedLabel('2026-05-29T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado 29 may')
    expect(formatSavedLabel('2025-12-24T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado 24 dic')
  })

  it('una fecha futura (reloj desincronizado) no rompe: "Guardado hoy"', () => {
    expect(formatSavedLabel('2026-06-13T10:00:00Z', tEs, 'es', NOW)).toBe('Guardado hoy')
  })
})

describe('formatSavedLabel (en)', () => {
  it('mantiene la salida en inglés cuando el locale es en', () => {
    expect(formatSavedLabel('2026-06-12T00:30:00Z', tEn, 'en', NOW)).toBe('Saved today')
    expect(formatSavedLabel('2026-06-10T10:00:00Z', tEn, 'en', NOW)).toBe('Saved 2 days ago')
    expect(formatSavedLabel('2026-05-29T10:00:00Z', tEn, 'en', NOW)).toBe('Saved May 29')
  })
})

describe('relativeDayLabel (es)', () => {
  it('expone el núcleo relativo sin prefijo, con el mismo corte por días UTC', () => {
    expect(relativeDayLabel('2026-06-12T01:00:00Z', tEs, 'es', NOW)).toBe('hoy')
    expect(relativeDayLabel('2026-06-11T23:00:00Z', tEs, 'es', NOW)).toBe('ayer')
    expect(relativeDayLabel('2026-06-08T10:00:00Z', tEs, 'es', NOW)).toBe('hace 4 días')
    expect(relativeDayLabel('2026-06-01T10:00:00Z', tEs, 'es', NOW)).toBe('la semana pasada')
    expect(relativeDayLabel('2026-05-20T10:00:00Z', tEs, 'es', NOW)).toBe('20 may')
  })

  it('en singular usa "hace 1 día"', () => {
    expect(relativeDayLabel('2026-06-10T10:00:00Z', tEs, 'es', NOW)).toBe('hace 2 días')
  })
})

describe('formatEditedLabel (es)', () => {
  it('prefija "editado" para la meta de drafts del dashboard (frame Vspox)', () => {
    expect(formatEditedLabel('2026-06-12T09:00:00Z', tEs, 'es', NOW)).toBe('editado hoy')
    expect(formatEditedLabel('2026-06-11T22:00:00Z', tEs, 'es', NOW)).toBe('editado ayer')
    expect(formatEditedLabel('2026-05-25T10:00:00Z', tEs, 'es', NOW)).toBe('editado 25 may')
  })
})
