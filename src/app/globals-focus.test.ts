import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// Regresión de la f38: el anillo global :focus-visible (f28) NO debe pintarse
// sobre inputs de texto / textarea (el foco se ve por el caret), pero SÍ debe
// conservarse en radio/checkbox/botones/links y en los campos crayon (f35).
// Validamos el contrato a nivel de globals.css porque jsdom no resuelve
// computed styles de pseudo-clases (:focus-visible) ni :has().

const cssPath = path.join(process.cwd(), 'src/app/globals.css')
const css = readFileSync(cssPath, 'utf8')

/** Normaliza espacios/saltos de línea para hacer regex tolerante al formato. */
const compact = css.replace(/\s+/g, ' ')

describe('globals.css — foco de inputs de texto (f38)', () => {
  it('suprime el anillo en textarea:focus-visible', () => {
    expect(compact).toMatch(/textarea:focus-visible/)
  })

  it('suprime el anillo en los inputs de tipo texto vía input:is(...):focus-visible', () => {
    const textTypes = ['text', 'email', 'password', 'search', 'url', 'tel', 'number']
    const isBlockMatch = compact.match(/input:is\(([^)]*)\):focus-visible/)
    expect(isBlockMatch).not.toBeNull()
    const isBlock = isBlockMatch?.[1] ?? ''
    for (const type of textTypes) {
      expect(isBlock).toContain(`[type='${type}']`)
    }
  })

  it('incluye el input sin atributo type (por defecto text)', () => {
    expect(compact).toMatch(/input:not\(\[type\]\):focus-visible/)
  })

  it('la regla del f38 declara outline:none y box-shadow:none', () => {
    // El bloque que agrupa textarea + input de texto + input sin type debe
    // anular outline y box-shadow.
    const rule = compact.match(
      /textarea:focus-visible,[^{]*input:not\(\[type\]\):focus-visible\s*\{([^}]*)\}/
    )
    expect(rule).not.toBeNull()
    const body = rule?.[1] ?? ''
    expect(body).toMatch(/outline:\s*none/)
    expect(body).toMatch(/box-shadow:\s*none/)
  })

  it('NO suprime el anillo de radio ni checkbox (no aparecen en el selector del f38)', () => {
    // El selector :is(...) del f38 no debe contener radio/checkbox/file/range/color.
    const isBlockMatch = compact.match(/input:is\(([^)]*)\):focus-visible/)
    const isBlock = isBlockMatch?.[1] ?? ''
    expect(isBlock).not.toContain("[type='radio']")
    expect(isBlock).not.toContain("[type='checkbox']")
    expect(isBlock).not.toContain("[type='file']")
    expect(isBlock).not.toContain("[type='range']")
    expect(isBlock).not.toContain("[type='color']")
  })

  it('mantiene el anillo global :focus-visible (f28) para botones/links/controles', () => {
    expect(compact).toMatch(
      /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-text-primary\)/
    )
  })

  it('mantiene el anillo de píldora de los campos crayon en el contenedor (f35)', () => {
    // El anillo crayon va en el <div> .crayon-field, no en el input → intacto.
    expect(compact).toMatch(
      /\.crayon-field:has\(input:focus-visible\)[^{]*\{[^}]*outline:\s*2px solid var\(--color-text-primary\)/
    )
  })
})
