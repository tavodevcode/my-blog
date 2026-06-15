import { describe, expect, it } from 'vitest'

import { absoluteUrl, SITE_URL } from './site'

describe('absoluteUrl', () => {
  it('prefija una ruta relativa con el SITE_URL', () => {
    expect(absoluteUrl('/post/foo')).toBe(`${SITE_URL}/post/foo`)
  })

  it('añade la barra inicial si falta', () => {
    expect(absoluteUrl('post/foo')).toBe(`${SITE_URL}/post/foo`)
  })

  it('devuelve sin tocar una URL ya absoluta http(s)', () => {
    const external = 'https://cdn.example.com/cover.png'
    expect(absoluteUrl(external)).toBe(external)
  })
})
