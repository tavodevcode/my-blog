# Review — feature 38 `remove_text_input_focus_ring`

**Veredicto:** APPROVED

## Resumen
La regla f38 en `src/app/globals.css` suprime `outline`/`box-shadow` del
`:focus-visible` global (f28) SOLO en `textarea` y en los `<input>` de tipo
texto (text/email/password/search/url/tel/number) e `input:not([type])`. Está
correctamente acotada: no toca radios, checkboxes, file/range/color, botones ni
links, y no rompe el anillo de píldora de los campos crayon (f35). `./init.sh`
(rápido) verde de punta a punta; los 660 unit tests pasan (incluidos los 7 de
regresión nuevos). El único rojo de `./init.sh --full` es el flaky preexistente
`a11y-seo.spec.ts:21`, demostrado AJENO a f38 reproduciéndolo en el commit base
limpio (ver más abajo).

## Validación foco (puntos del encargo)

### 1. Regla correcta y bien acotada — OK
`globals.css:504-517`:
```css
textarea:focus-visible,
input:is([type='text'],[type='email'],[type='password'],[type='search'],
         [type='url'],[type='tel'],[type='number']):focus-visible,
input:not([type]):focus-visible { outline: none; box-shadow: none; }
```
- Va DESPUÉS del bloque `:focus-visible` global (`globals.css:436-441`) y de TODO
  el bloque `.crayon-field` (f35, `globals.css:469-480`). Gana por orden de
  cascada Y por especificidad.
- Especificidad f38 `input:is([type='text'],...):focus-visible` = (0,2,1)
  (`:is()` toma la specificity de su arg más específico, `[type='text']` (0,1,0),
  + `:focus-visible` (0,1,0) + `input` (0,0,1)). El global `:focus-visible` es
  (0,1,0): el f38 gana limpio.

### 2. NO afecta radios/checkboxes — OK (punto crítico verificado)
- El selector NO usa un `input:focus-visible` genérico (grep en globals.css: el
  único `input:focus-visible` sin scope es dentro de `.crayon-field` y `:has()`).
- Visibility Public/Unlisted en `/write` son `<input type='radio'>`
  (`src/components/ui/write-editor.tsx:223` y `:242`). `[type='radio']` NO está
  en el `:is(...)` → conservan el anillo global f28 (a11y de teclado intacta).
- `grep type="checkbox"` en `src/`: 0 ocurrencias (solo en el test). No hay
  checkboxes que regresionar.
- file/range/color tampoco están en el selector.

### 3. Campos crayon intactos — OK
- El anillo de píldora va en el `<div>` contenedor
  (`.crayon-field:has(input:focus-visible)`, `globals.css:469-474`), no en el
  `<input>`. La regla f38 apunta al input/textarea → no toca el contenedor.
- Tests f35 verdes en aislamiento: `crayon-field-outline.test.tsx`,
  `auth-text-field.test.tsx`, `settings-text-field.test.tsx` → 19 passed.

### 4. Botones y links — OK
El `:focus-visible` global (`globals.css:436-441`) no se modificó; botones/links
no entran en el selector f38. Conservan su anillo.

### 5. Tests + verificadores — OK (con la salvedad del flaky, ver abajo)
- `src/app/globals-focus.test.ts` (7 casos): valida regla existe (textarea,
  inputs de texto, input sin type), `outline:none`+`box-shadow:none`, que NO
  incluye radio/checkbox/file/range/color, que el anillo global f28 sigue, y que
  el anillo de píldora crayon (f35, en el contenedor) sigue. Robusto al formato
  (normaliza espacios). 7 passed en aislamiento.
- `./init.sh` (rápido): VERDE — cero hex, lint neostandard limpio, typecheck
  limpio, 660 unit tests (123 files) verdes, cero deps nuevas.
- `./init.sh --full` (workers=2, stack local arriba): int verde, build OK,
  E2E **104 passed / 23 skipped / 1 failed**. El único fallo es
  `a11y-seo.spec.ts:21`.

## Checkpoints
- C1: [x] arnés completo, `./init.sh` exit 0.
- C2: [x] 1 feature in_progress (la 38); estado coherente.
- C3: [x] cambio respeta capas (solo CSS de tokens/foco en `globals.css`, el
  único sitio permitido); cero hex fuera de globals.css; sin imports nuevos.
- C4: [x] test colocado (`globals-focus.test.ts`); lint+typecheck limpios;
  `pnpm test:unit` 660 verdes. (Ver nota sobre el E2E flaky.)
- C5: [x] sin archivos basura nuevos atribuibles a f38.

## Fidelidad visual
**NO APLICA** — feature de comportamiento de foco, no de pantalla. Pencil/`.pen`
no codifica estados `:focus-visible`; `docs/design-map.md` no tiene frame de
input-focus. La evidencia relevante es de comportamiento (foco solo por caret),
cubierta por el contrato CSS del test y los criterios de aceptación. No hay
screenshot Pencil contra el que diferenciar.

## Sobre el rojo de `./init.sh --full` (por qué NO bloquea f38)
El único E2E rojo es `e2e/a11y-seo.spec.ts:21` ("tras navegar por un Link, el
foco queda en el <h1> del destino"). Es un FLAKY PREEXISTENTE de la carrera de
`requestAnimationFrame` del provider de foco de la f28
(`transition-router-provider.tsx:103` → `focusNewPageHeading`), AJENO a f38.

Atribución demostrada (no de palabra):
- f38 solo toca `globals.css` (regla de outline/box-shadow de inputs de texto) y
  añade `globals-focus.test.ts`. NO toca el provider, el `<h1>`, el `<main>` ni
  la navegación.
- Reproducido en el COMMIT BASE LIMPIO (HEAD = feature 36, antes de cualquier
  código f37/f38): stash de todos los cambios de `src/`+`e2e/` y 5 ejecuciones
  del test → **2 passed / 3 failed**. El test ya es flaky SIN f38.
- A/B con/sin el cambio de `globals.css`: ambos estados fallan en runs
  repetidos. No hay correlación entre el cambio f38 y el fallo; es timing puro.

Por tanto la condición real para cerrar f38 —`./init.sh` rápido verde + todos los
unit verdes (incl. regresión) + cero hex + sin regresiones de la f35— se cumple,
y el único rojo del `--full` es ruido preexistente fuera del scope de f38.

## Notas no bloqueantes (no atribuibles a f38, no condicionan la aprobación)
1. El árbol de trabajo mezcla cambios de DOS features sin commitear: f38
   (`globals.css`, `globals-focus.test.ts`) y f37 `writer_menu_entries`
   (`user-menu.tsx`, `user-menu.test.tsx`, `e2e/auth.spec.ts`,
   `progress/impl_writer_menu_entries.md`, `progress/review_writer_menu_entries.md`).
   f37 ya figura `done` en `feature_list.json` pero su código sigue sin commitear.
   Recomendación al leader: separar/committear por feature para trazabilidad.
2. El flaky `a11y-seo.spec.ts:21` es deuda real del provider de foco (f28); sería
   sano endurecerlo (esperar el frame con polling en vez de un único rAF) en una
   feature propia. No es trabajo de f38.

## Comandos ejecutados
- `./init.sh` → VERDE (660 unit, cero hex, lint, typecheck).
- `pnpm exec vitest run src/app/globals-focus.test.ts` → 7 passed.
- `pnpm exec vitest run crayon-field-outline/auth-text-field/settings-text-field`
  → 19 passed (f35 intacto).
- `pnpm exec supabase status` → arriba.
- `PLAYWRIGHT_WORKERS=2 ./init.sh --full` → int+build verdes; E2E 104 passed /
  23 skipped / 1 failed (solo `a11y-seo.spec.ts:21`).
- Atribución del flaky: base HEAD limpio, 5 runs de `a11y-seo.spec.ts:21`
  → 2 passed / 3 failed (preexistente, AJENO a f38).
- Verificación de selectores: `grep type="radio"/type="checkbox"` en `src/`,
  inspección de `write-editor.tsx` y de la cascada en `globals.css`.

**Cierre:** APROBADO. Feature 38 marcada `done` en `feature_list.json`.
