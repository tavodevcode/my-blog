import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { JsonLd } from './json-ld'

describe('JsonLd', () => {
  it('renderiza un <script type="application/ld+json"> con el objeto serializado', () => {
    const { container } = render(<JsonLd data={{ '@type': 'Article', headline: 'Hi' }} />)
    const script = container.querySelector('script[type="application/ld+json"]')

    expect(script).not.toBeNull()
    expect(JSON.parse(script?.textContent ?? '{}')).toEqual({
      '@type': 'Article',
      headline: 'Hi',
    })
  })

  it('escapa `<` para que un valor no pueda cerrar el tag script', () => {
    const { container } = render(<JsonLd data={{ headline: '</script><img>' }} />)
    const html = container.innerHTML

    expect(html).not.toContain('</script><img>')
    expect(html).toContain('\\u003c')
  })
})
