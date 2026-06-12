import { describe, expect, it } from 'vitest'

import { toIlikePattern } from './ilike-pattern'

describe('toIlikePattern', () => {
  it('envuelve el término en % para una búsqueda por substring', () => {
    expect(toIlikePattern('mapas')).toBe('%mapas%')
  })

  it('colapsa espacios repetidos y recorta extremos', () => {
    expect(toIlikePattern('  mapas   que mienten  ')).toBe('%mapas que mienten%')
  })

  it('sustituye los caracteres reservados de la gramática or() de PostgREST', () => {
    expect(toIlikePattern('mapas, (que) "mienten" \\')).toBe('%mapas que mienten%')
  })

  it('devuelve null para una query vacía o que queda vacía tras sanear', () => {
    expect(toIlikePattern('')).toBeNull()
    expect(toIlikePattern('   ')).toBeNull()
    expect(toIlikePattern(',()"')).toBeNull()
  })
})
