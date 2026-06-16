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

  // f39: el cuerpo es markdown; el excerpt es texto plano (cards, <meta>).
  it('quita negrita, cursiva y código inline dejando solo el texto', () => {
    expect(deriveExcerpt('Un texto con **negrita**, *cursiva* y `código`.'))
      .toBe('Un texto con negrita, cursiva y código.')
  })

  it('quita negrita/cursiva con guiones bajos (__x__ y _x_)', () => {
    expect(deriveExcerpt('Texto __fuerte__ y _suave_.')).toBe('Texto fuerte y suave.')
  })

  it('convierte un link [txt](url) en su texto visible', () => {
    expect(deriveExcerpt('Visita [gusblog](https://example.com) hoy.'))
      .toBe('Visita gusblog hoy.')
  })

  it('quita una imagen ![alt](url) dejando el alt', () => {
    expect(deriveExcerpt('![un faro](https://example.com/faro.png) en la costa.'))
      .toBe('un faro en la costa.')
  })

  it('quita el marcador de encabezado del primer párrafo', () => {
    expect(deriveExcerpt('## Mi gran título\n\nEl cuerpo.')).toBe('Mi gran título')
  })

  it('quita el marcador de cita del primer párrafo', () => {
    expect(deriveExcerpt('> Una cita memorable.')).toBe('Una cita memorable.')
  })

  it('quita el marcador de lista (viñeta o numerada) del primer párrafo', () => {
    expect(deriveExcerpt('- primer punto')).toBe('primer punto')
    expect(deriveExcerpt('1. primer paso')).toBe('primer paso')
  })

  it('salta un párrafo que queda vacío tras limpiar markdown', () => {
    // El primer "párrafo" es solo una imagen sin alt → vacío tras limpiar:
    // se descarta y se usa el siguiente bloque con texto real.
    expect(deriveExcerpt('![](https://example.com/x.png)\n\nEl contenido real.'))
      .toBe('El contenido real.')
  })
})
