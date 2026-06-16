# Feature 37 — writer_menu_entries

Fix: el dashboard (y Your Library en desktop) no eran accesibles desde la UI.
El `UserMenu` (dropdown del avatar en TopNav y MobileNav) solo ofrecía Settings
y Sign out; `/dashboard` y, en desktop, `/library` solo se alcanzaban escribiendo
la URL. Se añaden las entradas Dashboard y Your Library al dropdown, sobre Settings.

## Archivos modificados

- `src/components/layout/user-menu.tsx`
  - Añadidas dos entradas con `TransitionLink` **sobre** Settings, con el MISMO
    patrón/estilo que la entrada Settings existente:
    - **Dashboard** → `/dashboard`
    - **Your Library** → `/library`
  - Cada una: `role='menuitem'`, `onClick={() => setOpen(false)}` y las mismas
    clases (`block w-full rounded-lg px-3 py-2 text-left font-body text-sm
    text-text-primary hover:bg-surface-primary`).
  - Orden final del menú: **Dashboard, Your Library, Settings, Sign out**.
  - Actualizado el comentario de cabecera para reflejar las nuevas rutas (f18/f17/f19).
  - No se tocó el botón del avatar, el monograma sin avatar, ni la a11y
    existente (role=menu/menuitem, click-outside, Escape, foco). Es el mismo
    componente para desktop (avatar TopNav, size 36) y mobile (avatar MobileNav,
    size 30), así que el fix aplica a ambos automáticamente.

- `src/components/layout/user-menu.test.tsx`
  - Reescrito el test del menú abierto: ahora valida las **4 entradas** en orden
    con sus href/roles (Dashboard→/dashboard, Your Library→/library,
    Settings→/settings, Sign out con `type='submit'`), `length === 4` y que el
    menú las contiene.
  - Añadidos 2 tests de cierre: clicar Dashboard y clicar Your Library cierran
    el menú (`queryByRole('menu')` null). Los asserts existentes de reposo,
    monograma, size, Escape y click-fuera se mantienen.

- `e2e/auth.spec.ts`
  - Nuevo test (desktop-1440; skip en mobile, cubierto por su suite): con sesión
    recién creada, abre el menú del avatar del TopNav y navega a **/dashboard**
    (heading "Your stories") y a **/library** (heading "Your library") SIN
    escribir la URL; verifica que el menú se cierra al navegar a Dashboard.

## Decisiones de diseño

- El `UserMenu` es una extensión documentada fuera del diseño Pencil (no hay
  frame de dropdown), por lo que no se consultó MCP pencil: se reusó 1:1 el
  patrón de la entrada Settings ya existente (TransitionLink + role=menuitem +
  cierre al click + clases con tokens). Cero hex nuevos; cero dependencias nuevas.
- Sin literales hex fuera de `globals.css` (todo vía tokens existentes).
- TS estricto / neostandard (sin semicolons, comillas simples, 2 espacios).

## Resultado de verificación

`./init.sh` (modo rápido): **verde**.
- Tokens: cero hex fuera de globals.css. Lint limpio. Typecheck limpio.
- Unit: 122 files, **653 tests** verdes (651 previos + 2 nuevos de cierre del
  UserMenu; el test de las 4 entradas reemplaza al de 2 entradas).

`./init.sh --full` (Supabase + Docker arriba, E2E con `--workers=2`):
- Tokens / lint / typecheck / unit (653): verdes.
- Supabase local arriba; tests de integración verdes.
- Build de producción OK.
- E2E: 104 passed, 23 skipped, **1 failed**: `a11y-seo.spec.ts:21`
  ("tras navegar por un Link, el foco queda en el <h1> del destino").
  Es el **flaky conocido ajeno** a esta feature (mencionado en el brief): no
  toca el UserMenu ni la navegación de menú. Re-ejecutado aislado:
  `playwright test a11y-seo.spec.ts:21 --project=desktop-1440 --workers=1` →
  **1 passed**. El nuevo E2E del menú (auth.spec.ts) pasa en desktop y skip en
  mobile, como diseñado.

Nota: el modo rápido `./init.sh` queda **verde**; el único rojo del `--full` es
el flaky de a11y-seo bajo paralelismo, no una regresión de la feature 37.
