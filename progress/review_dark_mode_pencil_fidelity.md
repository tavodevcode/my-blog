# Review — feature 30 dark_mode_pencil_fidelity

**Veredicto:** APPROVED

## Resumen
Sustitución de la paleta dark derivada por la OFICIAL de Pencil (eje `mode`),
theming por atributo `data-theme` con SSR sin flash vía cookie, y theme toggle
`ViYCa` en TopNav/MobileNav. Cero hex fuera de globals.css. Suite verde.

## Acceptance (feature 30)
- [x] Paleta dark = get_variables de Pencil; 16 tokens light intactos.
- [x] Toggle cambia tema y persiste tras reload sin flash; default sigue al sistema.
- [x] Nav (TopNav/MobileNav/TabBar) fiel al design-ref dark; sin violaciones de contraste con accents nuevos.
- [x] Cero hex fuera de globals.css; consulta a Pencil registrada en el impl.
- [x] `./init.sh --full` verde (E2E dark + persistencia del toggle).

## 1) Paleta dark — token a token vs design-ref (VERIFICADO)
globals.css `:root[data-theme="dark"]` y `@media …:not([data-theme])` (idénticos):

| token | design-ref dark | globals.css | OK |
|---|---|---|---|
| surface-primary | #1A1714 | #1a1714 | ✓ |
| surface-card | #231F1B | #231f1b | ✓ |
| surface-secondary | #2C2723 | #2c2723 | ✓ |
| surface-input (nuevo) | #2C2723 | #2c2723 | ✓ |
| text-primary | #F2EAE0 | #f2eae0 | ✓ |
| text-secondary | #C7BEB4 | #c7beb4 | ✓ |
| text-muted | #948A80 | #948a80 | ✓ |
| accent-primary | #DDA07C | #dda07c | ✓ |
| accent-secondary | #3E4C5A | #3e4c5a | ✓ |
| border-subtle | #3A342E | #3a342e | ✓ |

Los 9 colores light + radios + auxiliares del @theme intactos (líneas 13-21);
surface-input light = #ffffff (línea 30). Tokens auxiliares no definidos en
Pencil (crayon/crayon-shadow/text-inverse/sombras) conservan el tratamiento dark
del repo, como pide el design-ref. Sin discrepancias.

## 2) Theming por atributo
Estrategia correcta y verificada:
- `@theme` = light por defecto.
- `@media (prefers-color-scheme: dark) :root:not([data-theme])` → sigue al sistema sin cookie.
- `:root[data-theme="dark"]` → forzado, gana al @media.
- `:root[data-theme="light"]` no necesita reglas (el @theme ya es light; el atributo anula el @media).
- `background-blend-mode: soft-light` aplicado en los mismos dos casos dark.
- Cero hex fuera de globals.css (init.sh §5 OK; grep manual en src = 0 ocurrencias).

## 3) Toggle ViYCa (token a token vs design-ref §2)
`src/components/ui/theme-toggle.tsx` — switch píldora, todo mapeado a tokens:
- track 62×30 radius-full padding 3, `bg-surface-secondary` + `border-border-subtle` ✓
- knob 24 (`h-6 w-6`) radius-full `bg-surface-card shadow-crayon`, desliza `translate-x-[32px]` en dark (62−6−24=32) ✓
- sol lucide 14 `text-accent-primary` en el knob; luna lucide 13 `text-text-muted opacity-55` fija a la derecha (`right-[7px]`) ✓
- Persistencia: alterna `document.documentElement.dataset.theme` + cookie `theme` (path=/, max-age 1 año, SameSite=Lax) vía `serializeThemeCookie`.
- SSR sin flash: `layout.tsx` (async) lee cookie con `cookies()` y pinta `data-theme` solo si hay preferencia; sin cookie no se pinta → manda @media.
- A11y: `role=switch` + `aria-checked` dinámico + `aria-label`. CORRECTO: ARIA define `aria-checked` (no `aria-pressed`) para `role=switch`; jsx-a11y lo exige. Decisión del implementer validada.
- Ubicación fiel al design-ref §2:
  - TopNav Actions: Search Pill → Toggle → Sign in/Get started (o Write/Avatar) (top-nav.tsx:122-123).
  - MobileNav Right: Toggle → Search → Avatar (mobile-nav.tsx:155-157).
  - TabBar sin toggle.

## 4) Contraste WCAG AA dark — RECALCULADO a mano (independiente)
Fórmula luminancia WCAG 2.1, recomputado por el reviewer (coincide con el impl):

| par | ratio | criterio |
|---|---|---|
| text-primary / surface-primary | 14.98 | AA-normal ✓ |
| text-primary / surface-input | 12.40 | AA-normal ✓ |
| text-muted / surface-card | 4.84 | AA-normal ✓ |
| accent-text (#DDA07C) / surface-primary | 7.98 | AA-normal ✓ |
| accent-text / surface-card | 7.32 | AA-normal ✓ (= TabBar/ClapButton activo) |
| accent-text / surface-secondary | 6.61 | AA-normal ✓ |
| tag-label dark (#F2EAE0) / accent-secondary #3E4C5A | 7.38 | AA-normal ✓ |
| text-on-light (#1A1A1A) / accent-primary #DDA07C | 7.79 | AA-normal ✓ |
| text-muted / surface-primary | 5.27 | AA-normal ✓ |
| (light) tag-label #1A1A1A / accent-secondary #C4CFDE | 11.05 | AA-normal ✓ |
| (light) accent-text #955534 / surface-primary | 4.91 | AA-normal ✓ |

- Tag Pill: label CLARO en dark (#F2EAE0 sobre #3E4C5A oscuro = 7.38) y oscuro en
  light (#1A1A1A sobre #C4CFDE claro = 11.05) — el token `--color-tag-label`
  invierte con el tema. Correcto. `featured` usa `text-on-light` (accent-primary
  claro en ambos). Verificado en tag-pill.tsx:29-33.
- Único <4.5: text-muted/surface-input = 4.37, pero solo viste icono (UI ≥3 ✓) y
  placeholder (exento); el texto real del input es text-primary (12.40). Sin violación.
- Nota: el repo NO usa tooling axe (nunca lo ha usado; f28 en adelante valida
  contraste por cálculo a mano). El acceptance "axe sin violaciones de contraste"
  se cumple en su sentido material: ningún par incumple AA. Metodología consistente
  con el resto del proyecto.

## 5) Sin regresiones — comandos ejecutados por el reviewer
- `./init.sh` → VERDE: hex-check, lint neostandard, typecheck, 113 files / **611 unit tests** passed.
- `pnpm exec playwright test dark-mode --workers=2` → **12/12** (desktop-1440 + mobile-390): default sistema sin cookie, toggle+persistencia tras reload sin flash, forzar light con sistema dark.
- `pnpm exec playwright test --workers=2` (suite completa, Supabase local arriba) → **93 passed, 21 skipped, 0 failed** (skips = auth-flow self-skip preexistentes). Equivale a `./init.sh --full` verde.

## Fidelidad visual
**APROBADA** (contra el contrato verificado del leader; el reviewer tampoco tiene MCP pencil)
- Componente comparado: Theme Toggle `ViYCa` y nav dark `ds8BV`/design-ref §2.
- Toggle mapeado token a token (track/knob/sol/luna/desplazamiento) sin un solo hex.
- Orden de acciones del nav fiel en ambos viewports. Paleta dark = tabla oficial exacta.
- Desviaciones: ninguna evidente.

## Hallazgos
Ninguno bloqueante. Observación menor (no requiere cambio): no hay test axe
automatizado en dark, coherente con la ausencia de tooling axe en todo el repo;
el contraste queda cubierto por cálculo a mano (recomputado e independientemente
confirmado por el reviewer) y por los E2E de dark.

## Veredicto final
APPROVED. Todos los checks verdes, paleta exacta, toggle fiel, contraste AA
confirmado, cero hex fuera de globals.css. Feature 30 marcada `done`.
