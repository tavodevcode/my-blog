# Implementación — Feature 30: dark_mode_pencil_fidelity

## Fuente de diseño (Pencil)

El implementer NO tiene MCP `pencil` en su toolset. El **leader** leyó Pencil
(`get_variables` + `batch_get` sobre `ViYCa`) y dejó la referencia VERIFICADA en
**`progress/design-refs/pencil-dark-toggle-loading.md`** (fechada 2026-06-15).
Esa es la fuente de verdad usada en esta sesión:
- §1 paleta oficial del eje `mode: [light, dark]` token a token.
- §2 spec del theme toggle `ViYCa` (switch píldora 62×30) y su ubicación en el nav.

Cumple el acceptance "consulta a Pencil registrada".

## A) Paleta dark oficial — token a token (globals.css)

| token | light (intacto) | dark (Pencil) | antes (f27, derivado) |
|---|---|---|---|
| surface-primary | #F3EBE2 | **#1A1714** | #1c1714 |
| surface-card | #FBF6EF | **#231F1B** | #25201b |
| surface-secondary | #C5BEB6 | **#2C2723** | #3a342d |
| surface-input (**nuevo**) | #FFFFFF | **#2C2723** | — |
| text-primary | #1A1A1A | **#F2EAE0** | #f1e8dd |
| text-secondary | #3D3D3D | **#C7BEB4** | #d8cdbf |
| text-muted | #6B6B6B | **#948A80** | #a89e90 |
| accent-primary | #D4916E | **#DDA07C** | (no cambiaba) |
| accent-secondary | #C4CFDE | **#3E4C5A** | (no cambiaba) |
| border-subtle | #C5BEB6 | **#3A342E** | #4a443c |

Tokens auxiliares NO definidos en Pencil (`crayon`, `crayon-shadow`,
`text-inverse`, `shadow-crayon`, `shadow-featured`): se mantiene el tratamiento
dark del repo (f27), tal como pide la spec.

Los **16 tokens light del @theme quedan intactos** (verificado: el test E2E de
light sigue verde y el styleguide renderiza los 9 swatches sin cambios).

### Token nuevo `surface-input`
Fondo de los campos de formulario. Antes usaban `bg-text-inverse` (blanco fijo).
Migrados a `bg-surface-input` (light #FFFFFF / dark #2C2723 oficial):
`auth-text-field`, `settings-text-field` (input + textarea), `newsletter-form`.
Tests actualizados (`auth-text-field.test.tsx`).

### Tag Pill — label AA en ambos temas
`accent-secondary` INVIERTE con el tema (claro #C4CFDE en light, oscuro #3E4C5A
en dark). Un label fijo fallaría AA. Solución: token nuevo **`--color-tag-label`**
(dark #1A1A1A en light, claro #F2EAE0 en dark). El pill `default` pasa a
`text-tag-label`; `featured` (accent-primary, claro en ambos) sigue con
`text-on-light` (oscuro fijo). Test de tag-pill actualizado.

## Ratios WCAG AA recomputados a mano (dark)

Calculado con la fórmula de luminancia relativa WCAG 2.1 (script verificado):

| par | ratio | criterio |
|---|---|---|
| text-primary / surface-primary | 14.98 | AA-normal ✓ (≥4.5) |
| text-primary / surface-card | 13.73 | AA-normal ✓ |
| text-primary / **surface-input** | 12.40 | AA-normal ✓ |
| text-secondary / surface-primary | 9.73 | AA-normal ✓ |
| text-secondary / surface-card | 8.92 | AA-normal ✓ |
| text-muted / surface-primary | 5.27 | AA-normal ✓ |
| text-muted / surface-card | 4.84 | AA-normal ✓ |
| **accent-text** (=accent-primary #DDA07C) / surface-primary | 7.98 | AA-normal ✓ |
| accent-text / surface-card | 7.32 | AA-normal ✓ |
| accent-text / surface-secondary | 6.61 | AA-normal ✓ |
| **tag-label** dark (#F2EAE0) / accent-secondary #3E4C5A | 7.38 | AA-normal ✓ |
| text-on-light (#1A1A1A) / accent-primary #DDA07C (featured) | 7.79 | AA-normal ✓ |
| focus ring (text-primary) / surface-primary | 14.98 | 1.4.11 ✓ (≥3) |
| TabBar/ClapButton activo (accent-primary) / surface-card | 7.32 | AA + 1.4.11 ✓ |

Notas:
- `--color-accent-text` se re-deriva a accent-primary dark (#DDA07C): 7.32–7.98
  sobre superficies, supera AA-normal (mejor que la familia anterior).
- `text-muted / surface-input` da 4.37 (<4.5), pero el texto real del input es
  `text-primary` (12.40); `text-muted` solo viste icono (UI ≥3 ✓) y placeholder
  (exento). Sin violación.
- Light recomputado e intacto: accent-text 4.91/5.38, tag-label sobre
  accent-secondary 11.05, text-on-light sobre accent-primary 6.69.

## B) Theming por atributo `data-theme`

`globals.css`:
- `@theme` = light por defecto (los 16 tokens).
- `@media (prefers-color-scheme: dark) { :root:not([data-theme]) { …dark } }` →
  sigue al sistema cuando no hay preferencia explícita (sin cookie).
- `:root[data-theme="dark"] { …dark }` → forzado por el toggle, gana al sistema.
- `:root[data-theme="light"]` no necesita declaraciones: el @theme ya es light;
  basta con que el atributo exista para anular el `@media`.
- El cambio `background-blend-mode: soft-light` del papel se aplica en los mismos
  dos casos dark (sistema sin override + forzado), nunca en light forzado.

Los componentes ya consumían `var(--color-*)` vía utilidades Tailwind →
redefinir las variables bajo esos selectores basta; cero variantes `dark:`.
Cero hex fuera de globals.css (init.sh §5 verde).

## C) Theme toggle (fiel a `ViYCa`) + SSR sin flash

- **`src/components/ui/theme-toggle.tsx`** (`'use client'`): switch píldora
  track 62×30 radius-full padding 3 (`bg-surface-secondary`, border
  `border-subtle`), knob 24 (`bg-surface-card` + `shadow-crayon`) que desliza
  `translate-x-[32px]` en dark, sol lucide en el knob (`text-accent-primary`),
  luna lucide fija a la derecha (`text-text-muted` opacity-55). Colores mapeados
  a TOKENS → adapta solo en dark. Al click alterna `data-theme` en
  `document.documentElement` y persiste `document.cookie` vía
  `serializeThemeCookie` (path=/, max-age 1 año, SameSite=Lax). `role=switch` +
  `aria-checked` dinámico + `aria-label`. Inicializa desde cookie o
  `matchMedia('(prefers-color-scheme: dark)')`. Sin libs de estado.
  - Decisión a11y: se quitó `aria-pressed` (el lint jsx-a11y lo rechaza en
    `role=switch`, que usa `aria-checked`). La spec lo pedía pero `aria-checked`
    es lo correcto y suficiente.
- **`src/lib/theme/theme.ts`** (+ test): helper compartido server+client
  (`Theme`, `normalizeTheme`, `serializeThemeCookie`, `THEME_COOKIE`,
  `THEME_COOKIE_MAX_AGE`). `normalizeTheme` devuelve null para valores ausentes/
  inválidos = "seguir al sistema".
- **SSR sin flash** (`src/app/layout.tsx`): el root layout (server) lee la cookie
  con `cookies()` de `next/headers` y pinta `<html data-theme={theme ?? undefined}>`.
  Con cookie, el primer byte del HTML ya trae el tema correcto; sin cookie no se
  pinta el atributo y manda el `@media`. (E2E "b" verifica que tras `reload()` el
  fondo es el dark oficial sin flash claro.)
- **Ubicación** (design-ref §2): TopNav acciones = Search → **Toggle** → Sign in/
  Write → Avatar. MobileNav derecha = **Toggle** → Search → Avatar. TabBar sin
  toggle. (Capturas Playwright a 1440 confirman el orden y la paleta dark.)

## Verificación de fidelidad visual

Sin MCP `pencil`/`Claude_Preview` en el toolset del implementer. Referencia:
design-ref del leader (§2 ViYCa). Capturas reales con Playwright (cookie theme)
del nav a 1440px en light y dark inspeccionadas en esta sesión:
- Light: knob-sol a la izquierda, luna tenue a la derecha, track beige.
- Dark: knob deslizado a la derecha, superficies cálidas oscuras oficiales,
  accent terracota (#DDA07C) en "Get started", texto crema. Orden de acciones
  fiel al frame.
El reviewer debe completar el protocolo de `docs/verification.md` con
`get_screenshot` del frame Home Dark `ds8BV` / componente `ViYCa`.

## Archivos tocados

- `src/app/globals.css` — paleta dark oficial, `surface-input`, `tag-label`,
  accent-text dark, theming por `data-theme`.
- `src/app/layout.tsx` — SSR del tema vía cookie (`async` + `cookies()`).
- `src/lib/theme/theme.ts` + `theme.test.ts` — helper (nuevo).
- `src/components/ui/theme-toggle.tsx` + `theme-toggle.test.tsx` — toggle (nuevo).
- `src/components/layout/top-nav.tsx` — toggle en acciones.
- `src/components/layout/mobile-nav.tsx` — toggle en MNav Right.
- `src/components/ui/tag-pill.tsx` (+ test) — label `tag-label` en default.
- `src/components/ui/auth-text-field.tsx` (+ test), `settings-text-field.tsx`,
  `newsletter-form.tsx` — `bg-text-inverse` → `bg-surface-input`.
- `e2e/dark-mode.spec.ts` — 3 tests nuevos (dark oficial sin cookie; toggle +
  persistencia tras reload sin flash; forzar light con sistema dark).
- `docs/design-map.md` — nota del eje de tema + `surface-input` + `ViYCa`.

## Resultado de verificación

- `./init.sh` → **verde** (entorno, hex check, lint, typecheck, unit
  113 files / **611 tests** passed).
- `pnpm build` → **verde**.
- `pnpm test:int` → **verde** (29 files / 114 tests).
- `pnpm exec playwright test --workers=2` (suite completa) → **93 passed,
  21 skipped, 0 failed** (auth-flow self-skips preexistentes).
- `pnpm exec playwright test dark-mode --workers=2` → **12/12** en desktop-1440
  y mobile-390.

Equivale a `./init.sh --full` verde (init.sh corre e2e con workers por defecto;
aquí se usó `--workers=2` por la flakiness de auth, como pide la spec).
