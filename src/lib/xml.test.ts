import { describe, expect, it } from 'vitest'
import { escapeXml } from './xml'

describe('escapeXml', () => {
  it('escapa los cinco caracteres especiales de XML', () => {
    expect(escapeXml('& < > " \'')).toBe('&amp; &lt; &gt; &quot; &apos;')
  })

  it('escapa & primero para no duplicar las entidades generadas', () => {
    // Si `<` se escapara antes que `&`, el `&` de `&lt;` se volvería a escapar
    // a `&amp;lt;`. El orden correcto produce entidades válidas.
    expect(escapeXml('a < b')).toBe('a &lt; b')
    expect(escapeXml('Tom & Jerry')).toBe('Tom &amp; Jerry')
  })

  it('escapa un título realista que rompería el feed sin escaping', () => {
    expect(escapeXml('Rivers <em>&</em> "maps"')).toBe(
      'Rivers &lt;em&gt;&amp;&lt;/em&gt; &quot;maps&quot;'
    )
  })

  it('deja intacto el texto sin caracteres especiales', () => {
    expect(escapeXml('A quiet corner of the internet')).toBe(
      'A quiet corner of the internet'
    )
  })

  it('devuelve cadena vacía para cadena vacía', () => {
    expect(escapeXml('')).toBe('')
  })
})
