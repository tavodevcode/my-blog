import { describe, expect, it } from 'vitest'

import { deriveExcerpt } from './excerpt'

describe('deriveExcerpt', () => {
  it('devuelve el primer párrafo completo si es corto', () => {
    const body = 'Primer párrafo corto.\n\nSegundo párrafo que no debe salir.'
    expect(deriveExcerpt(body)).toBe('Primer párrafo corto.')
  })

  it('normaliza saltos de línea y espacios internos del párrafo', () => {
    expect(deriveExcerpt('  línea uno\nlínea   dos  ')).toBe('línea uno línea dos')
  })

  it('salta párrafos vacíos iniciales', () => {
    expect(deriveExcerpt('\n\n  \n\nEl contenido real.')).toBe('El contenido real.')
  })

  it('trunca en límite de palabra con elipsis si supera 180 caracteres', () => {
    const body = `${'palabra '.repeat(40)}final.`
    const excerpt = deriveExcerpt(body)
    expect(excerpt).not.toBeNull()
    expect(excerpt!.length).toBeLessThanOrEqual(181)
    expect(excerpt!.endsWith('…')).toBe(true)
    expect(excerpt).not.toMatch(/palabr…$/)
  })

  it('devuelve null para un cuerpo vacío o solo espacios', () => {
    expect(deriveExcerpt('')).toBeNull()
    expect(deriveExcerpt('   \n\n  ')).toBeNull()
  })
})
