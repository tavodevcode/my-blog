# Implementación — feature 36 `dark_mode_component_fidelity`

> Fix de fidelidad del dark mode contra los frames dark de Pencil. Fuente de
> verdad verificada: `progress/audit_dark_mode_fidelity.md`, sección **CORRECCIÓN
> DEL LEADER (verificado contra bindings crudos del .pen)**. El toolset de este
> implementer NO incluye MCP pencil; se implementó contra el contrato verificado
> por el leader (qué tematiza vs. qué es literal fijo), no de memoria ni leyendo
> el `.pen`. Los 2 falsos positivos del cuerpo del audit (H6 surface-input, H8
> button secondary / tag pill default) NO se tocaron.

## Causa raíz (recordatorio)

El bloque dark de `globals.css` (f30) re-tematizaba 4 valores que en el `.pen`
son **literales fijos** (idénticos en light y dark), divergiendo de los frames
dark. Además 2 componentes forzaban labels/sombras fijos que el `.pen` tematiza.

## A) `src/app/globals.css` — overrides dark eliminados

En `@theme` (valores light = literales fijos del `.pen`, ahora también vigentes en dark):
- `--color-crayon: #5b4636` — antes en dark `#caa07e`. Restaurado el marrón.
- `--color-crayon-shadow: #5b463652` — antes en dark `#00000066`. Restaurado el
  tono cálido offset (2,3); `--shadow-crayon` ya usaba `var()` → hereda solo.
- `--color-text-inverse: #ffffff` — antes en dark `#2b251f`. Label del Button
  Primary vuelve a blanco.
- `--shadow-featured: 0 2px 4px 0 #00000008, 0 12px 32px 0 #0000000f` — antes en
  dark oscurecida a `#40/#6b`. Restaurada la sombra suave.

Concretamente, en los DOS bloques dark
(`@media (prefers-color-scheme: dark) :root:not([data-theme])` y
`:root[data-theme="dark"]`) se **eliminaron** las redeclaraciones de:
`--color-text-inverse`, `--color-crayon`, `--color-crayon-shadow`,
`--shadow-crayon` y `--shadow-featured`. Ahora heredan los valores del `@theme`.
Se dejó una NOTA explicando por qué no se redefinen.

### Tokens eliminados (quedaron sin uso tras el cambio B)
- `--color-text-on-light` (del `@theme` + ambos bloques dark) — solo lo usaba el
  tone `featured` de TagPill.
- `--color-tag-label` (del `@theme` + ambos bloques dark) — solo lo usaba el tone
  `default` de TagPill.

  Verificado con grep que ninguna otra parte de `src/` los referencia (solo
  quedan menciones en comentarios explicativos, no en `var()`/clases).

### Token añadido
- `--shadow-toggle-knob: 0 1px 3px #0000002e;` (dentro de `@theme`) — sombra suave
  del knob del Theme Toggle (LWLVD del `.pen`), literal fijo en ambos temas.

### Doc actualizada
El bloque-comentario de contraste WCAG AA dark se actualizó: se quitaron las
filas de los tokens eliminados, y se añadió la sección **DESVIACIÓN AA ACEPTADA**
(ver más abajo).

## B) `src/components/ui/tag-pill.tsx` — label sigue el tema

`TONE_CLASSES`:
- `default`: `bg-accent-secondary text-tag-label` → `bg-accent-secondary text-text-primary`
- `featured`: `bg-accent-primary text-text-on-light` → `bg-accent-primary text-text-primary`
- `muted`: sin cambios (`bg-surface-secondary text-text-primary`).

El `.pen` liga el label del Tag Pill (default Y featured) a `$text-primary`
(tematiza): claro en dark, oscuro en light. Test `tag-pill.test.tsx` actualizado
(default y featured esperan `text-text-primary`).

## C) `src/components/ui/theme-toggle.tsx` — sombra suave del knob

El knob pasó de `shadow-crayon` (dura) a `shadow-(--shadow-toggle-knob)` (suave,
blur 3 offset 0,1, vía el token nuevo de globals.css — cero hex en el componente).
Test `theme-toggle.test.tsx`: añadido caso que verifica que el knob lleva
`shadow-(--shadow-toggle-knob)` y NO `shadow-crayon`.

## D) `src/components/ui/post-article.tsx` — avatar stroke mobile (LOW)

Implementado limpio: los avatares de byline (size 44) y bio (size 64) llevan
`max-md:border-[1.5px] max-md:border-crayon` (stroke crayon SOLO en mobile, frame
ViaBi/k2AKJQ; desktop intacto). Se usó la prop `className` en vez de `outlined`
(que es always-on). Test `post-article.test.tsx`: añadido caso que verifica el
stroke mobile-only en ambos avatares y que NO hay `border-crayon` always-on.

## NO TOCADO (falsos positivos del audit, ya correctos)
- `--color-surface-input` (tematiza bien a `#2C2723` en dark).
- Button **secondary** (`bg-surface-card text-text-primary border-text-primary`).
- Tag pill default fill `bg-accent-secondary` (solo cambió el label, no el fill).

## Desviación WCAG AA ACEPTADA (decisión de producto del usuario: FIDELIDAD)

Por fidelidad estricta a los frames dark, dos labels claros quedan sobre el
accent terracota dark (`accent-primary #DDA07C`) por DEBAJO de WCAG AA. Esto
**anula** las afirmaciones AA de esos labels concretos del review de la f30:
- **H3** Button Primary label `text-inverse` (#FFFFFF) / accent-primary dark
  → ~1.93:1 (< AA). Antes la f30 lo ponía oscuro `#2b251f` (~7.8:1).
- **H5** Tag Pill `featured` label (=text-primary #F2EAE0) / accent-primary dark
  → ~1.73:1 (< AA). Antes la f30 lo ponía `#1a1a1a` (~7.79:1).

Afecta: labels del Button Primary (Start reading, Sign in, Publish, Save changes…),
segmento activo del Auth Toggle, pluma del logo, y el pill "Featured" del Featured
Card en dark. Es una desviación **aceptada y documentada**; el reviewer NO debe
bloquear por ella. **El resto de contrastes dark siguen cumpliendo AA** (texto sobre
surfaces, accent-text, tag-label default sobre accent-secondary, focus ring).
Documentada también en el bloque-comentario de `globals.css`.

## Light mode SIN cambios

- En `@theme` solo se eliminaron 2 tokens auxiliares ya sin uso (`text-on-light`,
  `tag-label`) y se añadió `--shadow-toggle-knob` (token nuevo, sin impacto en
  light existente). Los 16 tokens de diseño y los valores light de
  crayon/crayon-shadow/text-inverse/shadow-featured son **idénticos** a antes.
- Solo se editaron los DOS bloques dark; el comportamiento light de los
  componentes (tag-pill, theme-toggle, post-article) es el mismo:
  - tag-pill default/featured en light: `text-text-primary` = `#1a1a1a`, mismo
    color oscuro que el fijo anterior (`tag-label`/`text-on-light` eran `#1a1a1a`)
    → **idéntico en light**, solo cambia en dark (donde antes divergía).
  - theme-toggle: la sombra del knob cambia en AMBOS temas (era el bug), ahora
    fiel al `.pen`.
  - post-article: el stroke crayon es `max-md:` → desktop (light y dark) intacto.
- E2E `light mode (default)` verde (bg claro intacto).

## Fidelidad visual (dark)

Implementado contra el contrato verificado por el leader (bindings crudos del
`.pen`), no contra screenshots de imaginación. Resultado esperado en los frames
dark referenciados (home `ds8BV`, signin `czLln`, article `i1Spm`/`ViaBi`, write
`GwdzM`):
- Trazos crayon de botones/pills/avatares/inputs/logo vuelven a **marrón** (`#5b4636`).
- Sombras crayon recuperan el **tono cálido** offset (2,3) (`#5b463652`).
- Labels del **Button Primary blancos** sobre el accent terracota.
- Cards featured/stat/value/bio recuperan la **sombra suave** (no oscurecida).
- Pill "Featured" con label **claro** (text-primary) en dark.
- Knob del toggle con **sombra suave** (no la crayon dura).
- Avatares de `/article` con **stroke crayon en mobile**.

> El reviewer debe ejecutar el protocolo de fidelidad visual de
> `docs/verification.md` con MCP pencil (`get_screenshot` de los frames dark vs.
> preview a 1440×900 / 390×844). Este implementer no dispone de MCP pencil.

## Verificación

- `./init.sh` → **VERDE** (cero hex fuera de globals.css, lint neostandard,
  typecheck tsc estricto, 651 unit tests — +2 nuevos: theme-toggle knob,
  post-article avatar stroke).
- `pnpm exec playwright test e2e/dark-mode.spec.ts --workers=2` → **12/12 verde**
  (desktop-1440 + mobile-390): home dark, article dark, light intacto, toggle dark
  oficial, persistencia sin flash, forzar light con sistema dark. Ninguna
  expectativa del spec dependía de los valores cambiados (comprueba luminancia de
  bg/fg y `DARK_SURFACE_PRIMARY`, todos intactos).

## Archivos modificados
- `src/app/globals.css` — overrides dark eliminados, 2 tokens eliminados, 1 token
  añadido, doc de contraste actualizada.
- `src/components/ui/tag-pill.tsx` — labels default/featured → `text-text-primary`.
- `src/components/ui/tag-pill.test.tsx` — expectativas default/featured.
- `src/components/ui/theme-toggle.tsx` — knob → `shadow-(--shadow-toggle-knob)`.
- `src/components/ui/theme-toggle.test.tsx` — test del knob.
- `src/components/ui/post-article.tsx` — avatar stroke crayon mobile-only.
- `src/components/ui/post-article.test.tsx` — test del stroke mobile-only.

## Estado
Feature 36 en `in_progress`. NO marcada `done` (espera veredicto del reviewer).
