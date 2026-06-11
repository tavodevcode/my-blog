import { describe, expect, it } from 'vitest'

import { slugify } from './slugify'

describe('slugify', () => {
  it('convierte un título simple a minúsculas con guiones', () => {
    expect(slugify('The bakery at the end')).toBe('the-bakery-at-the-end')
  })

  it('elimina acentos y diacríticos (NFKD)', () => {
    expect(slugify('El río recuerda más allá')).toBe('el-rio-recuerda-mas-alla')
    expect(slugify('Crème brûlée à la São Paulo')).toBe('creme-brulee-a-la-sao-paulo')
  })

  it('colapsa separadores consecutivos en un solo guión', () => {
    expect(slugify('night   bus -- route')).toBe('night-bus-route')
    expect(slugify('one, two; three!')).toBe('one-two-three')
  })

  it('recorta guiones al inicio y al final', () => {
    expect(slugify('  ¡Hola, mundo!  ')).toBe('hola-mundo')
    expect(slugify('---title---')).toBe('title')
  })

  it('conserva los dígitos', () => {
    expect(slugify('E2E bakery 1781129667390')).toBe('e2e-bakery-1781129667390')
  })

  it('devuelve cadena vacía si no queda nada slugificable', () => {
    expect(slugify('¡¿!?')).toBe('')
    expect(slugify('')).toBe('')
  })
})
