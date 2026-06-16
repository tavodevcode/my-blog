# Audit de fidelidad — DARK MODE (gusblog)

> Generado por el workflow `dark-fidelity-audit` (15 agentes, 14/14 pantallas,
> 32 frames dark de Pencil — desktop + mobile — cobertura completa). 59 hallazgos
> crudos → 9 consolidados.

## Resumen ejecutivo

Causa raíz única: **el bloque dark de `src/app/globals.css` re-tematiza tokens que
en el `.pen` NO están tematizados por modo** (son hex fijos, idénticos en light y
dark). Al invertirlos en dark, la app diverge del diseño en casi todas las pantallas.
La feature 30 puso bien los 10 tokens de color oficiales; el problema está en 5
tokens AUXILIARES (crayon, crayon-shadow, text-inverse, shadow-featured, +
componentes embebidos) que se derivaron en vez de mantenerse fijos.

**Tensión fidelidad vs a11y:** 2-3 overrides dark se introdujeron a propósito en la
f30 para cumplir WCAG AA. La fidelidad 1:1 con Pencil los contradice → son decisión
de producto, no bugs puros.

## Hallazgos consolidados

| # | Token / archivo | Pencil dark | App hoy | Sev | Conflicto a11y |
|---|---|---|---|---|---|
| H1 | `--color-crayon` (globals.css dark) | `#5b4636` fijo | `#caa07e` (aclarado) | HIGH | No |
| H2 | `--color-crayon-shadow` | `#5b463652` fijo | `#00000066` | MED | No |
| H3 | `--color-text-inverse` | `#ffffff` fijo | `#2b251f` | HIGH | **Sí** |
| H4 | `--shadow-featured` | suave (#00000008/0f) | oscurecida (#40/#6b) | MED | No |
| H5 | TagPill featured label (`--color-text-on-light`) | `#F2EAE0` (claro) | `#1a1a1a` fijo | HIGH | **Sí** |
| H6 | `--color-surface-input` | `#ffffff` (input blanco) | `#2c2723` | LOW | Sí (leve) |
| H7 | ThemeToggle knob shadow | suave `#0000002e` blur3 | `shadow-crayon` dura | LOW | No |
| H8 | Button secondary / borde / TagPill default | crema/azul-claro + texto/borde oscuro | invertidos (oscuro+texto claro) | HIGH/MED | No (legibles) |
| H9 | Avatar stroke en /article SOLO mobile | stroke `#5b4636` | sin stroke | LOW | No (depende H1) |

### Detalle de los conflictos a11y (H3, H5)
- **H3** `--color-text-inverse` = `#ffffff` (Pencil) sobre `accent-primary` dark `#DDA07C` ≈ **1.7–2.0:1 → FALLA WCAG AA**. El `#2b251f` actual da ≈7.8:1. Afecta labels de Button Primary (Start reading, Sign in, Publish, Save changes…), el segmento activo del Auth Toggle y la pluma del logo, en 13/14 pantallas.
- **H5** TagPill featured: Pencil quiere label `#F2EAE0` (claro) sobre `#DDA07C` → también falla AA. El `#1a1a1a` actual da 7.79:1.
- Opción de compromiso para ambos: **oscurecer un poco `accent-primary` en dark** para que el texto blanco pase AA (diverge levemente del `#DDA07C` de Pencil pero mantiene labels blancos fieles).

### Fixes SIN conflicto (aplicables ya, pura fidelidad)
- **H1**: `--color-crayon: #5b4636` en los dos bloques dark (L169 y L196). Corrige TODOS los trazos crayon (botones, pills, avatares, crests, plates, inputs, logo) en 13/14 pantallas.
- **H2**: `--color-crayon-shadow: #5b463652` (L170/197); la redeclaración de `--shadow-crayon` ya usa `var()`.
- **H4**: `--shadow-featured` a los valores light suaves (L172/199).
- **H6**: input blanco en dark (`--color-surface-input: #ffffff` + texto del input oscuro) — fiel y legible (texto oscuro sobre blanco).
- **H7**: knob del toggle con sombra suave `shadow-[0_1px_3px_#0000002e]` (no la crayon dura) — editar `theme-toggle.tsx`.
- **H8**: Button secondary = relleno crema + label/borde oscuros también en dark; TagPill default = azul claro + label oscuro; borde de botones oscuro en dark. Todos son combos claro+texto-oscuro → **legibles** y fieles. Editar `button.tsx` / `tag-pill.tsx` (probablemente vía tokens dedicados en globals.css para no meter hex en componentes).
- **H9**: stroke crayon en los avatares de `/article` solo en mobile (`max-md:border-[1.5px] max-md:border-crayon`). Depende de H1.

## Plan de fix (orden)
1. **H1+H2+H4** — una edición en los dos bloques dark de `globals.css` (resuelve ~50 hallazgos en las 14 pantallas).
2. **H3+H5** — decisión de producto (fidelidad blanca vs WCAG AA; o compromiso oscureciendo accent-primary dark).
3. **H6, H7, H8, H9** — ediciones puntuales (inputs/toggle/button/tag-pill/post-article), vía tokens nuevos en globals.css para respetar "cero hex fuera de globals.css".

## Cobertura
14/14 pantallas, 32 frames dark, 0 fallos de Pencil. Ilustraciones PNG descartadas (no cambian por tema; solo sus bordes/sombras crayon, cubiertos por H1/H2).

---

## CORRECCIÓN DEL LEADER (verificado contra bindings crudos del .pen)

El leader releyó las definiciones CRUDAS de Pencil (`batch_get resolveVariables:false`) de
`EyXGJ` (Button Primary), `jMLFa` (Button Secondary), `n2Hj0` (Tag Pill) y `OCTnb`
(Featured Card). **Regla de fidelidad:** un color es FIJO si en el `.pen` es un literal hex,
y TEMATIZA si es un `$variable`. Esto confirma unos hallazgos y **desmiente otros** (el audit
juzgó mal algunos colores por screenshot).

### Bugs CONFIRMADOS (literales/fijos que el dark tematiza por error) → aplicar
- **H1** trazos crayon = `#5B4636` **literal** (en EyXGJ/jMLFa/n2Hj0). `--color-crayon` NO debe
  redefinirse en dark (hoy `#caa07e`). → quitar override, queda `#5b4636`.
- **H2** sombra crayon = `#5B463652` **literal** (effect de EyXGJ/jMLFa). `--color-crayon-shadow`
  NO debe redefinirse en dark (hoy `#00000066`). → queda `#5b463652`.
- **H3** label Button Primary = `#FFFFFF` **literal** (Yvo60). `--color-text-inverse` NO debe
  redefinirse en dark (hoy `#2b251f`). → `#ffffff`. **Decisión usuario: FIDELIDAD** (blanco;
  documentar desviación WCAG AA, ~1.9:1 sobre accent-primary dark).
- **H4** sombra featured = `#00000008` + `#0000000f` **literal** (effect de OCTnb). `--shadow-featured`
  NO debe redefinirse en dark (hoy `#40/#6b`). → valores light suaves.
- **H5** label del Tag Pill (default Y featured) = `$text-primary` **tematizado**. El código fuerza
  un label oscuro fijo (`--color-text-on-light`/`--color-tag-label`). Fidelidad → el label debe
  seguir `text-primary` (claro en dark). El pill "Featured" (n2Hj0 con fill `$accent-primary`)
  tendrá label claro en dark. **Decisión usuario: FIDELIDAD** (label claro; desviación AA).
- **H7** knob del ThemeToggle = sombra suave **`#0000002e` blur 3 offset (0,1)** literal (LWLVD), no
  la crayon dura. → editar `theme-toggle.tsx` usando un token nuevo en globals.css (no hex en el
  componente).
- **H9** (verificar en frame mobile ViaBi): avatares de byline/bio en `/article` con stroke crayon
  SOLO en mobile. LOW; depende de H1.

### Hallazgos DESMENTIDOS (el código YA es correcto — NO tocar)
- **H6** `--color-surface-input`: `get_variables` lo da explícitamente **tematizado** (light `#FFFFFF`,
  dark `#2C2723`). El input oscuro en dark es FIEL. El audit lo leyó mal. → sin cambio.
- **H8** Button **secondary** (`jMLFa`): fill `$surface-card` + label `$text-primary` (ambos
  TEMATIZAN). En dark va oscuro con texto claro = lo que ya hace el código. Borde = `$text-primary`
  (tematiza). Tag pill default (`n2Hj0`): fill `$accent-secondary` + label `$text-primary` (tematizan).
  Todo correcto. El audit juzgó mal los screenshots. → sin cambio.

### Alcance final del fix (feature 36)
Tokens en `globals.css` (dos bloques dark): quitar overrides de `--color-crayon`,
`--color-crayon-shadow`, `--color-text-inverse`, `--shadow-featured` (que hereden el valor light).
Componentes: `tag-pill.tsx` (label → `text-text-primary` ambos tonos), `theme-toggle.tsx` (knob →
sombra suave vía token), `post-article.tsx` (avatar stroke mobile, verificar). **Nota AA:** H3 y H5
introducen texto claro sobre accent-primary en dark (~1.9:1, < AA) — desviación ACEPTADA por
decisión de fidelidad; documentarla (deja sin efecto las afirmaciones AA de esos labels en el review
de la f30). El reviewer NO debe bloquear por esa desviación concreta.
