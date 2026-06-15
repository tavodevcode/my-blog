# Review — feature 35 `fix_input_focus_style`

**Veredicto:** APPROVED

## Resumen
El fix elimina el anillo rectangular doble en los campos crayon: el anillo de
foco se pinta ahora en el CONTENEDOR `.crayon-field` (sigue su forma
`rounded-full`/`rounded-lg`) y se neutraliza el outline/box-shadow rectangular
del `<input>`/`<textarea>` interno. Verificado a nivel de píxel en runtime, no
de palabra.

## Acceptance (feature 35)
- A1 (un solo anillo limpio rounded-full, click o teclado): [x]
  Runtime en /signin (click de ratón): el input casa `:focus-visible` pero
  `outlineStyle: none`, `boxShadow: none`; el contenedor `.crayon-field` pinta
  `outline-width 2px`, `outline-style solid`, `border-radius 9999px` (píldora,
  no los 6px de radius-md), `outline-offset 2px`. Borde doble rectangular
  eliminado.
- A2 (aplica a TODOS los campos crayon): [x]
  - `auth-text-field.tsx` (contenedor `crayon-field rounded-full`) → cubre
    email/name de signin/signup/reset.
  - `auth-password-field.tsx` → hereda de AuthTextField; el eye-toggle es
    `<button>` y conserva su `:focus-visible` de control (la neutralización
    solo afecta input/textarea, no button). Verificado en CSS.
  - `settings-text-field.tsx` → input `rounded-full` Y textarea BIO
    `rounded-lg`, ambos con `crayon-field`.
  - `settings-password-field.tsx` → hereda de SettingsTextField; eye-toggle
    intacto.
  - `search-field.tsx` → `form[role=search]` con `crayon-field`; el clear es
    `<button>` con su foco propio.
  - `newsletter-form.tsx` → `<span>` envoltorio con `crayon-field rounded-full`.
  Barrido de `CrayonFieldOutline`/`<input>`/`<textarea>` en src confirma que no
  queda ningún campo crayon de texto sin la clase. Los inputs fuera de scope
  (write-editor title/body textareas y radios, hidden inputs, tabs auth-form-panel)
  no son campos crayon de texto y quedan correctamente fuera del fix.
- A3 (visible AA ≥3:1 light+dark; foco de botones/links NO cambia): [x]
  Contraste recalculado: anillo `text-primary` sobre `surface-input`:
  - Light #1A1A1A sobre #FFFFFF → 17.4:1.
  - Dark #F2EAE0 sobre #2C2723 → 12.4:1 (y ~15:1 sobre la página).
  Muy por encima de 3:1 en ambos temas. El `:focus-visible` global de la f28
  (botones/links) y `main:focus { outline:none }` quedan intactos: el diff de
  globals.css es puramente aditivo (solo se añaden reglas `.crayon-field` tras
  el bloque existente).
- A4 (cero hex fuera de globals.css; sin regresiones a11y/teclado; init.sh
  verde): [x] init.sh VERDE (cero hex, lint, typecheck, 122 files / 649 tests
  — antes 644, +5 nuevos, sin regresión). E2E auth (incluido el nuevo test de
  foco) + search verdes en desktop-1440 y mobile-390 (15 passed, 1 skipped,
  workers=2).

## Checkpoints globales (CHECKPOINTS.md)
- C1 (arnés completo, init.sh exit 0): [x]
- C2 (estado coherente, 1 in_progress, dones con tests): [x]
- C3 (arquitectura, cero hex, sin supabase-js directo, un solo lockfile): [x]
  El cambio vive 100% en `components/ui/` (presentación pura) + globals.css.
- C4 (verificación real, tests colocados, lint/typecheck, E2E del flujo): [x]
  Tests unitarios añadidos junto a cada componente; E2E de foco en e2e/auth.spec.ts.
- C5 (sesión cerrada, sin basura, history): [x] (a confirmar por el leader en el
  cierre; no quedan temporales de esta review).

## Fidelidad visual
**APROBADA**
- Naturaleza: fix de estado de foco. Los frames Pencil (WLzu1/signin,
  VgRWr/settings, LA8cn/search, ogQAa/newsletter) no dibujan el estado de foco
  del input, así que el criterio relevante es la GEOMETRÍA del anillo en
  runtime, verificada con Playwright sobre el preview real (no de memoria):
  - Frame de referencia funcional: Sign In `WLzu1` a 1440 / `ksJo2` a 390.
  - Resultado: un único anillo `2px solid text-primary`, `border-radius 9999px`
    (píldora, fiel a la forma `rounded-full` del campo crayon), `offset 2px`;
    el input interno ya no pinta su rectángulo `radius-md`.
- Desviaciones: ninguna. El campo en reposo no cambia (mismo CrayonFieldOutline);
  solo desaparece el borde doble al enfocar.

## Comandos ejecutados
- `./init.sh` → VERDE (cero hex, lint, typecheck, 122 files / 649 tests passed).
- Sonda runtime de geometría (Playwright sobre app en :3000, desktop-1440):
  INNER `{matchesFocusVisible:true, outline:none, boxShadow:none}`;
  CONTAINER `{outlineWidth:2px, outlineStyle:solid, outlineColor:rgb(26,26,26),
  borderRadius:9999px, outlineOffset:2px}`; DARK `{outlineColor:rgb(242,234,224),
  bg:rgb(44,39,35)}`.
- `pnpm exec playwright test e2e/auth.spec.ts -g "el foco del campo email"
  --workers=2` → 2 passed (desktop-1440 + mobile-390).
- `pnpm exec playwright test e2e/auth.spec.ts e2e/search.spec.ts --workers=2`
  → 15 passed, 1 skipped (sin regresiones en auth/search).

## Cambios requeridos
Ninguno.
