# Impl — Feature 38: remove_text_input_focus_ring

## Bug
El anillo global `:focus-visible` (f28, `src/app/globals.css` ~L436:
`outline: 2px solid var(--color-text-primary); outline-offset: 2px;
border-radius: var(--radius-md); box-shadow: 0 0 0 2px var(--color-surface-primary)`)
se pinta sobre TODOS los controles, incluidos los `<input>` de texto y los
`<textarea>` que no son campos crayon. Se ve como un recuadro negro grueso, muy
feo en los textareas borderless del editor `/write` (título y cuerpo, con
`outline-none` por diseño) y en inputs de texto sueltos (tags, resend/profile
forms).

## Decisión (usuario)
En los inputs de TEXTO el foco se indica solo con el caret (patrón
Medium/Notion). Campos crayon mantienen su anillo de píldora; radios /
checkboxes / botones / links mantienen el suyo.

## Fix — regla añadida en `src/app/globals.css`
Colocada DESPUÉS del bloque global `:focus-visible` y de TODO el bloque
`.crayon-field` (f35), para ganar por orden de cascada:

```css
textarea:focus-visible,
input:is(
  [type='text'],
  [type='email'],
  [type='password'],
  [type='search'],
  [type='url'],
  [type='tel'],
  [type='number']
):focus-visible,
input:not([type]):focus-visible {
  outline: none;
  box-shadow: none;
}
```

Acompañada de un comentario que documenta el porqué (caret como afordancia de
foco; decisión f38) y por qué excluye otros controles.

### Por qué excluye radio/checkbox (y file/range/color/submit/button)
El selector cubre EXCLUSIVAMENTE:
- `textarea`,
- `<input>` de tipo texto: `text`, `email`, `password`, `search`, `url`,
  `tel`, `number`,
- `<input>` sin atributo `type` (por defecto es `text`).

NO contiene `[type='radio']`, `[type='checkbox']`, `[type='file']`,
`[type='range']`, `[type='color']`, ni cubre `<button>`/`<a>`. Esos controles
NO tienen caret parpadeante, así que su única afordancia de foco es el anillo:
deben conservarlo por a11y (WCAG 2.4.7). Como la regla apunta a tipos concretos
de input, esos controles caen fuera y siguen heredando el anillo global f28.

## Confirmaciones de no-regresión

### (a) Campos crayon NO se afectan
El anillo de píldora de los campos crayon (auth/settings/search/newsletter,
f35) se pinta en el CONTENEDOR `.crayon-field:has(input:focus-visible)` /
`.crayon-field:has(textarea:focus-visible)`, que es un `<div>`, NO el `<input>`.
La regla nueva del f38 apunta al `input`/`textarea`, no al `.crayon-field`, así
que el anillo del contenedor sigue intacto. (Además, la f35 ya neutralizaba el
anillo rectangular del input INTERNO con `.crayon-field input:focus-visible {
outline: none; box-shadow: none }`, que permanece sin cambios.)
Los tests RTL de la f35 (`crayon-field-outline.test.tsx`, `auth-text-field`,
`settings-text-field`, `search-field`, `newsletter-form`) siguen verdes.

### (b) Radios Visibility de /write conservan su foco
Localizados en `src/components/ui/write-editor.tsx` (L222-228 Public, L241-247
Unlisted): son `<input type="radio" name="visibility" ...>`. `type="radio"` NO
está en el `:is(...)` del f38 → no entran en la supresión → conservan el anillo
`:focus-visible` global. Verificado con grep que en `src/` no hay ningún
`type="checkbox"`.

### Textareas del editor cubiertos
`write-editor.tsx` L174 (`name="title"`) y L184 (`name="body"`): `<textarea>`
con `outline-none`. Antes recibían el box-shadow del anillo global aun con
`outline-none` de Tailwind; ahora la regla f38 anula también `box-shadow` →
foco solo por caret, como pide el diseño borderless.

## Archivos modificados
- `src/app/globals.css` — regla del f38 + comentario (tras el bloque
  `.crayon-field`).
- `src/app/globals-focus.test.ts` — NUEVO test de regresión (7 casos): valida
  que la regla existe (textarea, inputs de texto, input sin type, outline:none +
  box-shadow:none), que NO incluye radio/checkbox/file/range/color, que el
  anillo global f28 sigue presente y que el anillo de píldora crayon del
  contenedor (f35) sigue presente. Robusto a formato (normaliza espacios).

## Verificación

### `./init.sh` (rápido) — VERDE
- Cero hex fuera de globals.css: OK
- Lint (neostandard): limpio
- Typecheck (tsc --noEmit): limpio
- Tests unitarios: 123 files, **660 passed** (653 previos + 7 nuevos)
- `[OK] Entorno listo`

### `./init.sh --full` (con workers=2) — solo flaky ajeno
- Supabase local arriba: OK
- Tests de integración: verdes
- Build de producción: OK
- E2E: **104 passed, 23 skipped, 1 failed**. El único fallo es
  `e2e/a11y-seo.spec.ts:21` (`tras navegar por un Link, el foco queda en el
  <h1> del destino`), el flaky conocido y AJENO a esta feature (carrera de
  timing del `requestAnimationFrame` del provider de foco de la f28 bajo
  workers paralelos). **Re-ejecutado en aislamiento con `--workers=1`: PASA**
  (1 passed). El f38 solo suprime outline/box-shadow de inputs de texto; no
  toca la lógica de foco programático del provider.

## Notas
- Nota visual jsdom: jsdom no resuelve computed styles de `:focus-visible` ni
  `:has()`, así que el test de regresión valida el contrato a nivel de
  `globals.css` (no DOM). La confirmación de que el radio conserva foco y el
  textarea no, se apoya en el análisis del selector + el spec CSS.
- Cero dependencias nuevas. Cero hex (la regla no usa color). TS estricto,
  neostandard, 4 capas respetadas.
