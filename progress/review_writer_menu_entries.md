# Review — feature 37 writer_menu_entries

**Veredicto:** APPROVED

## Resumen
El `UserMenu` ahora ofrece **Dashboard → Your Library → Settings → Sign out**
en ese orden. Las dos entradas nuevas usan `TransitionLink` + `role='menuitem'`
+ `onClick={() => setOpen(false)}` con EXACTAMENTE las mismas clases que la
entrada Settings existente (`block w-full rounded-lg px-3 py-2 text-left
font-body text-sm text-text-primary hover:bg-surface-primary`). Como es el mismo
componente montado en TopNav (size 36) y MobileNav (size 30), el fix aplica a
desktop y mobile sin tocar nada más.

## Acceptance (feature 37)
- A1 — UserMenu con enlaces a /dashboard y /library además de Settings y Sign
  out, desktop y mobile: [x]
  - `src/components/layout/user-menu.tsx:78-93` (Dashboard /dashboard, Your
    Library /library) sobre Settings (`:94-101`).
  - Mismo componente usado en `top-nav.tsx:134` y `mobile-nav.tsx:165`.
- A2 — Cada entrada usa TransitionLink, role=menuitem y cierra el menú al click;
  a11y intacta: [x]
  - `TransitionLink`, `role='menuitem'`, `onClick={() => setOpen(false)}` en
    ambas entradas. role=menu/menuitem, click-outside (`pointerdown`) y Escape
    sin cambios (`user-menu.tsx:26-45`, `72-77`).
- A3 — Desde el nav con sesión se llega a /dashboard y /library sin escribir la
  URL: [x] — E2E `e2e/auth.spec.ts:50-79` (desktop-1440) verde: abre el menú,
  navega a /dashboard (heading "Your stories") y a /library (heading
  "Your library"); verifica el cierre del menú al navegar a Dashboard.
- A4 — Tests RTL del UserMenu actualizados (4 entradas con href); cero hex fuera
  de globals.css; ./init.sh verde: [x]
  - `user-menu.test.tsx:34-56` afirma las 4 entradas en orden con href/roles y
    `length === 4`; `:58-67` y `:69-78` afirman el cierre al clicar Dashboard y
    Your Library. Cero hex (grep limpio en el componente y el spec). ./init.sh
    verde.

## Checkpoints
- C1 (arnés completo, ./init.sh exit 0): [x]
- C2 (estado coherente, 1 in_progress -> ahora done): [x]
- C3 (arquitectura: layout component, cero hex fuera de globals.css, sin
  supabase-js directo, solo pnpm): [x]
- C4 (verificación real: test colocado, lint+typecheck limpios, E2E presente,
  test:unit > 0 verde): [x]
- C5 (sesión cerrada: sin archivos sospechosos): [x]

## Fidelidad visual (features de UI)
**N/A — extensión documentada fuera del diseño Pencil.**
El UserMenu (dropdown del avatar) NO tiene frame en `my-blog.ui.lib.pen` (es una
extensión documentada desde la f8; el diseño no trae menú). No hay referencia
Pencil contra la que comparar píxeles, por lo que el protocolo de fidelidad
visual no aplica. Las entradas nuevas reusan 1:1 el patrón visual de la entrada
Settings ya aprobada (mismos tokens, mismas clases), garantizando consistencia
con el sistema de diseño. Sin hex nuevos, sin valores mágicos.

## Verificación ejecutada
- `./init.sh` (rápido): **VERDE** — 122 files, **653 tests** unit verdes;
  lint neostandard limpio; typecheck limpio; cero hex fuera de globals.css;
  único lockfile pnpm.
- `pnpm db:reset`: verde (seed determinista).
- E2E nuevo aislado: `playwright test e2e/auth.spec.ts -g "el menú del avatar
  navega a Dashboard y Your Library" --project=desktop-1440 --workers=1` ->
  **1 passed**.
- Suite E2E completa `--workers=2`: **104 passed, 23 skipped, 1 failed**. El
  único rojo es `a11y-seo.spec.ts:21` ("tras navegar por un Link, el foco queda
  en el h1 del destino"), flaky CONOCIDO Y AJENO bajo paralelismo (no toca el
  UserMenu ni la navegación de menú). Re-ejecutado aislado:
  `playwright test e2e/a11y-seo.spec.ts:21 --project=desktop-1440 --workers=1`
  -> **1 passed**. No es regresión de la f37.

## Deps / regresiones
- Cero dependencias nuevas (`package.json`/`pnpm-lock.yaml` sin cambios).
- Cero hex fuera de globals.css.
- 651 unit previos -> 653 (el test de 2 entradas se reemplaza por el de 4; +2
  tests de cierre Dashboard/Your Library). Sin regresiones.

## Cambios requeridos
Ninguno.
