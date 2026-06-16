# Review — feature 36 `dark_mode_component_fidelity`

**Veredicto:** APPROVED

Gate de aprobación contra el contrato verificado por el leader
(`progress/audit_dark_mode_fidelity.md` § CORRECCIÓN DEL LEADER) y el bloque
`acceptance` de la feature 36. El código coincide con el spec de bindings crudos
del `.pen`. Mi toolset no incluye MCP pencil; verificación contra el contrato
verificado, valores de tokens y reproducción de init.sh + e2e.

## Tokens dark corregidos (globals.css) — VERIFICADO

Valores en `@theme` (light = literal fijo del .pen, ahora vigente también en dark):
- `--color-crayon: #5b4636`  (L54)  — antes dark `#caa07e`. OK
- `--color-crayon-shadow: #5b463652` (L55) — antes dark `#00000066`. OK
- `--color-text-inverse: #ffffff` (L56) — antes dark `#2b251f`. OK
- `--shadow-featured: 0 2px 4px 0 #00000008, 0 12px 32px 0 #0000000f` (L77) — antes
  dark oscurecida (#40/#6b). OK

Mecanismo correcto: en los DOS bloques dark
(`@media (prefers-color-scheme: dark) :root:not([data-theme])`, L152-176; y
`:root[data-theme="dark"]`, L181-200) NO hay redeclaraciones de
crayon / crayon-shadow / text-inverse / shadow-crayon / shadow-featured: heredan
el `@theme`. Hay NOTA explicativa en ambos bloques. Light mode NO cambió: los
valores light de esos 4 tokens son los mismos literales.

Token añadido `--shadow-toggle-knob: 0 1px 3px #0000002e` (L81), literal fijo.
Tokens eliminados `--color-text-on-light` / `--color-tag-label`: confirmado por
grep que NO quedan en `var()`/clases (solo 2 menciones en comentarios).

## Componentes — VERIFICADO
- `tag-pill.tsx` TONE_CLASSES: default `bg-accent-secondary text-text-primary`,
  featured `bg-accent-primary text-text-primary`, muted sin cambios. Label
  text-primary en ambos tonos. OK. Test actualizado (default + featured esperan
  `text-text-primary`).
- `theme-toggle.tsx` knob: `shadow-(--shadow-toggle-knob)`, NO `shadow-crayon`.
  Cero hex en el componente. OK. Test verifica el token y la ausencia de shadow-crayon.
- `post-article.tsx` avatares byline (44) y bio (64):
  `max-md:border-[1.5px] max-md:border-crayon` (stroke crayon SOLO mobile, vía
  className, no `outlined`). Desktop intacto. OK. Test verifica mobile-only en
  ambos avatares y la ausencia de `border-crayon` always-on.

## NO tocado (falsos positivos del audit) — VERIFICADO
- `--color-surface-input`: sigue tematizando a `#2c2723` en ambos bloques dark. OK
- Button secondary: `bg-surface-card text-text-primary` (button.tsx:30). OK
- Tag pill default fill: `bg-accent-secondary` (solo cambió el label). OK

## Contraste WCAG AA dark (calculado a mano)
AA cumplido por el resto de contrastes (no bloquea):
- text-primary #f2eae0 / surface-primary #1a1714 = **14.98** (AA ✓)
- text-muted #948a80 / surface-card #231f1b = **4.84** (AA ✓ ≥4.5)
- tag-label default (=text-primary) / accent-secondary #3e4c5a = **7.38** (AA ✓)

Desviación AA ACEPTADA (decisión de fidelidad del usuario, documentada en el
informe del implementer y en el comentario de globals.css L140-147) — NO bloquea:
- text-inverse #ffffff / accent-primary #dda07c = **2.24** (< AA)
- featured pill (=text-primary) / accent-primary #dda07c = **1.88** (< AA)

## Acceptance criteria
- C1 (tokens dark de los 2 bloques: crayon/crayon-shadow/text-inverse/shadow-featured): [x]
- C2 (tag-pill label ambos tonos text-text-primary; toggle knob sombra suave token; avatar stroke crayon mobile): [x]
- C3 (verificación visual dark registrada en el informe del implementer; frames home ds8BV / signin czLln / article i1Spm-ViaBi / write GwdzM): [x] (registrada en `progress/impl_dark_mode_component_fidelity.md` § Fidelidad visual; el implementer no tiene MCP pencil, contrastado contra el contrato verificado por el leader)
- C4 (desviación AA H3/H5 documentada; resto de contrastes dark intactos): [x]
- C5 (cero hex fuera de globals.css; light sin cambios; ./init.sh verde): [x]

## Fidelidad visual (UI)
**APROBADA (contra el contrato verificado por el leader)**
- El gate visual 1:1 con Pencil lo ejecutó el leader (bindings crudos verificados
  → spec en el audit). Este reviewer no dispone de MCP pencil; confirmó que el
  código coincide literalmente con ese spec (qué es literal fijo vs. qué tematiza)
  y que los valores resultantes (marrón crayon #5b4636, sombra crayon cálida
  #5b463652, label primary blanco, featured con sombra suave) están en su sitio.
- Desviaciones de fidelidad respecto al .pen: ninguna. Desviaciones AA: las 2
  documentadas y aceptadas (H3/H5).

## Comandos ejecutados
- `./init.sh` → **VERDE**: cero hex fuera de globals.css, lint neostandard,
  typecheck tsc estricto, 122 test files / **651 tests passed**.
- `pnpm exec playwright test e2e/dark-mode.spec.ts --workers=2` → **12/12 passed**
  (desktop-1440 + mobile-390): home dark, article dark, light intacto, toggle dark
  oficial, persistencia sin flash, forzar light con sistema dark.
- grep cero-hex fuera de globals.css: limpio.
- grep refs huérfanas a `text-on-light` / `tag-label`: solo en comentarios.

## Cambios requeridos
Ninguno.
