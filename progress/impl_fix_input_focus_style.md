# impl — feature 35 `fix_input_focus_style`

## Causa raíz (confirmada)

Los campos auth/settings/search/newsletter son una píldora `rounded-full` (o
`rounded-lg` en el textarea BIO) con contorno crayon SVG (`CrayonFieldOutline`)
y un `<input>`/`<textarea>` interno transparente. La regla global de la f28

```css
:focus-visible {
  outline: 2px solid var(--color-text-primary);
  outline-offset: 2px;
  border-radius: var(--radius-md);   /* 6px */
  box-shadow: 0 0 0 2px var(--color-surface-primary);
}
```

se aplicaba al `<input>` interno y pintaba un anillo RECTANGULAR de `radius-md`
(6px) que NO sigue la forma `rounded-full` del campo → borde doble desalineado
sobre el contorno crayon. Los `<input>` de texto en Chromium casan
`:focus-visible` también con click de ratón (verificado en el probe: tras
`click()`, `el.matches(':focus-visible') === true`), así que el defecto se veía
también al hacer clic, no solo con teclado.

## Enfoque elegido (el más limpio del repo: clase compartida + globals.css)

Una sola clase utilitaria `crayon-field` en el CONTENEDOR de cada campo crayon,
y dos reglas nuevas en `globals.css` (único sitio con permiso de hex/estilos):

```css
.crayon-field:has(input:focus-visible),
.crayon-field:has(textarea:focus-visible) {
  outline: 2px solid var(--color-text-primary);
  outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--color-surface-primary);
}

.crayon-field input:focus-visible,
.crayon-field textarea:focus-visible {
  outline: none;
  box-shadow: none;
}
```

- El anillo se pinta en el contenedor; como `outline`/`box-shadow` heredan el
  `border-radius` del elemento, sobre un contenedor `rounded-full` el anillo se
  lee como una píldora limpia (sin override de `border-radius`).
- Se neutraliza el anillo rectangular del input/textarea interno.
- Mismos valores y mismo color (`--color-text-primary`) que la f28 → a11y
  intacta. El `:focus-visible` global de botones/links NO se toca; el eye-toggle
  del password es un `<button>` y conserva su propio anillo (verificado).
- `:has()` está soportado por el target Chromium de Playwright (probe OK).

## Campos crayon a los que aplica (clase en el contenedor)

| Componente | Contenedor con `crayon-field` | Notas |
|---|---|---|
| `auth-text-field.tsx` | div `rounded-full` 360×46 | cubre email/name de signin/signup/reset |
| `auth-password-field.tsx` | (hereda de AuthTextField) | el eye-toggle button mantiene su foco propio |
| `settings-text-field.tsx` | div `rounded-full` 420×46 **y** div `rounded-lg` 560×84 (BIO textarea) | |
| `settings-password-field.tsx` | (hereda de SettingsTextField) | eye-toggle button intacto |
| `search-field.tsx` | `<form role=search>` `rounded-full` 560×52 | el clear button mantiene su foco propio |
| `newsletter-form.tsx` | `<span>` envoltorio (se le añadió `rounded-full`) | el input es rounded-full; el ring va en el span |

## Chequeo de contraste (WCAG 1.4.11 ≥3:1 / 2.4.7)

Color del anillo = `--color-text-primary` (cambia por tema), sobre `surface-input`:

- **Light:** anillo `#1A1A1A` sobre input `#FFFFFF` → ~17:1.
- **Dark:** anillo `#F2EAE0` sobre input `#2C2723` → ~12.3:1 (probe confirmó
  `outlineColor: rgb(242,234,224)` sobre `bg: rgb(44,39,35)`).

Ambos muy por encima de 3:1, y el hueco `box-shadow` (surface-primary) mantiene
el anillo legible también sobre fondos oscuros del propio control. Anillo
claramente visible con teclado y con ratón.

## Tests

- Unit (vitest), añadidos/ajustados:
  - `auth-text-field.test.tsx`: el contenedor lleva `crayon-field`; el input
    lleva `outline-none`.
  - `settings-text-field.test.tsx`: contenedor del input y del textarea BIO
    llevan `crayon-field`.
  - `search-field.test.tsx`: el `form[role=search]` lleva `crayon-field`.
  - `newsletter-form.test.tsx`: el contenedor del input lleva
    `crayon-field rounded-full`.
- E2E (`e2e/auth.spec.ts`, ambos projects desktop-1440 + mobile-390): al hacer
  click en el email de `/signin`, el input casa `:focus-visible` pero su
  `outline-style` es `none` y su `box-shadow` es `none`; el contenedor
  `.crayon-field` pinta `outline-width >=2px` `solid`. Verde en ambos projects.

## Resultado de verificación

- `./init.sh` → VERDE. Lint limpio, typecheck limpio, cero hex fuera de
  globals.css, **122 test files / 649 tests passed** (antes 644; +5 nuevos).
- E2E relacionados verdes (con Supabase local arriba, `--workers=2`):
  `auth` (4/4), `search`, `settings`, `home`, `dark-mode` — sin regresiones.
- `a11y-seo.spec.ts:21` (foco tras navegación) es el **flaky conocido** ajeno a
  este cambio: falla bajo carga paralela, **pasa en aislado** (verificado). El
  resto de `a11y-seo` (incluido axe de contraste) pasa.

## Archivos tocados

- `src/app/globals.css` (reglas `.crayon-field` tras el bloque `:focus-visible`)
- `src/components/ui/auth-text-field.tsx`
- `src/components/ui/settings-text-field.tsx` (input + textarea)
- `src/components/ui/search-field.tsx`
- `src/components/ui/newsletter-form.tsx`
- tests: `auth-text-field.test.tsx`, `settings-text-field.test.tsx`,
  `search-field.test.tsx`, `newsletter-form.test.tsx`, `e2e/auth.spec.ts`

(auth-password-field y settings-password-field NO se tocan: heredan la clase de
sus wrappers; sus eye-toggle son `<button>` con foco de control intacto.)
