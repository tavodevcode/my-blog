# Impl — Feature 47 `write_editor_chrome`

Editor `/write`: volver al dashboard + menú de cuenta completo (UserMenu).
Estado: **PASS, listo para reviewer** (feature sigue en `in_progress`, NO marcada `done`).

## Problema (de `progress/explore_write_chrome.md`)
`/write` vive en el route group `(editor)` con layout passthrough → NO monta
TopNav/MobileNav, que son los únicos sitios donde se renderiza `UserMenu`. Por eso:
- el avatar de la Editor Bar (`BarAvatar`) era decorativo (sin dropdown), y
- los únicos "salir" (logo desktop y `X` mobile) iban a `/` (home), no a `/dashboard`.

## Cambios (archivo:línea)

### `src/components/ui/write-editor.tsx`
- **Imports (3-8):** `ArrowLeft` añadido a lucide; importado `UserMenu` desde
  `@/components/layout/user-menu`; **eliminado** el import de `Avatar` (solo lo
  usaba `BarAvatar`).
- **Eliminada la función `BarAvatar`** (antes líneas 91-105): quedaba sin uso al
  sustituirla por `UserMenu`.
- **Editor Bar, bloque izquierdo (header, ~219-247):**
  - La `X` "Close editor" (mobile, `max-md:flex`) ahora es `TransitionLink
    href='/dashboard'` (antes `/`). P9L6xs: "cerrar editor" → volver a tus historias.
  - **Nuevo back link desktop** (`max-md:hidden`): `TransitionLink href='/dashboard'`
    con icono lucide `ArrowLeft` (18px) + texto "Dashboard", `font-caption text-sm
    text-text-secondary hover:text-text-primary`. Colocado al inicio del bloque
    izquierdo, antes del logo.
  - El logo `gusblog` (desktop) se mantiene como enlace a `/` (home), tal como pedía
    la feature ("mantén el logo gusblog como enlace a home si ya lo es").
- **Editor Bar, bloque derecho (~251-253):** `BarAvatar` reemplazado por
  `<UserMenu name={user.name} avatarUrl={user.avatarUrl} />`. `WriteEditorUser` ya
  tiene `name` + `avatarUrl` (el shape que `UserMenu` necesita) → sin cambios de
  props ni de `page.tsx`. El contenedor `<span className='flex max-md:hidden'>` se
  mantiene: el UserMenu del editor es solo-desktop (en mobile la salida al dashboard
  la cubre la `X`).
- Comentario del header actualizado para explicar el chrome de navegación del editor.

### `src/components/ui/write-editor.test.tsx` (tests RTL)
- Añadido `vi.mock('@/lib/actions/auth', ...)` (el `signOut` que dispara el "Sign out"
  del UserMenu).
- Test del Editor Bar: el logo sigue a `/`; comentario aclara que el avatar es ahora
  el botón del UserMenu (la `img` sigue presente).
- **Nuevo test:** "tiene un back link a /dashboard en el Editor Bar (desktop)" — `link`
  por nombre "Dashboard", `href=/dashboard`, `max-md:hidden`.
- **Nuevo test:** "el avatar del Editor Bar es el UserMenu real" — abre el menú,
  verifica las 4 `menuitem` (Dashboard `/dashboard`, Your Library `/library`,
  Settings `/settings`, Sign out submit) y que Esc lo cierra.
- Test mobile actualizado: la `X` ahora va a `/dashboard`; verifica que el back link
  desktop y el contenedor del UserMenu son `max-md:hidden`.
- El resto de la accesibilidad del UserMenu (role menu/menuitem, click-fuera, cierre
  al click) ya está cubierta por `src/components/layout/user-menu.test.tsx` (f37) —
  **reusada, no duplicada**.

## Decisiones de diseño
- **Back al dashboard (desktop):** elegí el patrón explícito "← Dashboard"
  (`TransitionLink` + `ArrowLeft`) **en vez de** reapuntar el logo a `/dashboard`,
  porque (a) la feature lo pide así ("añade un control 'volver al dashboard' = link a
  /dashboard con icono arrow-left") y (b) deja el logo `gusblog` como enlace a home,
  como pide el enunciado. El back link es un control de extensión (Mkyd0 solo dibuja
  el logo), mismo criterio que el UserMenu de la f37 (sin frame de dropdown); lo
  maqueté discreto con el lenguaje del Editor Bar (font-caption, text-secondary) para
  no competir visualmente con el logo.
- **Back al dashboard (mobile):** reapunté la `X` "Close editor" a `/dashboard` (1
  cambio de href). Semánticamente "cerrar el editor" → "volver a tus historias"
  (dashboard) encaja, y P9L6xs no tiene espacio para un control extra.
- **UserMenu solo-desktop en el editor:** mantuve el contenedor `max-md:hidden` que ya
  tenía `BarAvatar` (P9L6xs no dibuja avatar en la M Write Bar). En mobile el acceso al
  dashboard queda cubierto por la `X`→`/dashboard`. No se introduce un avatar nuevo en
  la barra mobile para no desviarse del frame.
- **Reuso total del UserMenu (f37):** no se duplica markup ni accesibilidad; el editor
  monta el mismo componente que TopNav/MobileNav.
- Sin tocar modelo de datos, server actions ni el layout `(editor)`. Flujo Write/Preview
  (f44), date picker (f45), visibility (f40) y publish date (f41) intactos.

## Fidelidad visual (vs Mkyd0 desktop / P9L6xs mobile, light + dark)
Capturas reales del editor `/write` autenticado (Playwright/Chromium, sesión seed
maya.linde), guardadas en `progress/design-refs/`:
- `impl-f47-desktop-light.png`, `impl-f47-desktop-light-menu.png`
- `impl-f47-desktop-dark.png`, `impl-f47-desktop-dark-menu.png`
- `impl-f47-mobile-light.png`, `impl-f47-mobile-dark.png`

Comparación contra `Mkyd0.png` / `P9L6xs.png`:
- **Desktop:** Editor Bar = `← Dashboard` + `gusblog` + `Draft` a la izquierda;
  `Save draft` (secondary) + `Publish` (primary terracota) + avatar a la derecha.
  Composición, tipografías (Playfair título, Inter cuerpo, Geist badge/back),
  tokens, sidebar Story settings, tabs Write/Preview y date picker fieles a Mkyd0
  (el back link es la extensión declarada). El menú abierto reproduce el UserMenu del
  TopNav: surface-card + sombra crayon, 4 entradas, anclado bajo el avatar.
- **Mobile (P9L6xs):** `X` arriba-izquierda + `Draft` centrado + `Publish`; M Toolbar
  inferior. Visualmente idéntico al ref (el único cambio es el destino de la `X`,
  invisible en la captura). Sin scroll horizontal.
- **Dark:** back link, logo y entradas del menú con contraste correcto sobre los
  surfaces dark; nada se rompe.

Nota: no había MCP Pencil/Claude Preview en esta sesión; se usaron los PNG de
referencia provistos (`Mkyd0.png`, `P9L6xs.png`) y capturas Playwright a 1440×900 /
390×844, como indicó la tarea.

## Verificación

### `./init.sh` (resultado real)
```
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes — Test Files 128 passed (128), Tests 745 passed (745)
[OK] Entorno listo.
```
(feature_list.json: 49 features, 1 in_progress — la 47.)

### E2E del editor (`pnpm exec playwright test e2e/write.spec.ts`)
```
Running 6 tests using 5 workers
✓ [desktop-1440] signin → /write → draft → topic → cover → publish → visible en el feed
✓ [desktop-1440] modo Preview (f44): escribir con formato → Preview coincide → publicar
✓ [desktop-1440] usuario anónimo en /write es redirigido a /signin
✓ [mobile-390]   usuario anónimo en /write es redirigido a /signin
2 skipped (los flujos mobile que usan la sidebar Story settings, solo-desktop por P9L6xs — skip preexistente)
4 passed (7.0s)
```
Ningún locator del e2e dependía del avatar/logo viejo → no hubo que ajustar el spec.
Supabase local arriba durante la corrida.

## Acceptance — estado
- [x] Control visible para volver al dashboard en desktop (back link `← Dashboard`) y
  mobile (`X`→`/dashboard`), fiel a Mkyd0/P9L6xs.
- [x] El avatar del editor abre el UserMenu con Dashboard, Your Library, Settings y
  Sign out (las 4 de la f37) con su accesibilidad (role menu/menuitem, Esc, cierre al
  click — heredada).
- [x] No se rompe el layout `(editor)` ni el flujo Write/Preview (f44); fiel en light
  y dark.
- [x] Tests RTL del editor (back link + UserMenu) actualizados; cero hex fuera de
  globals.css; `./init.sh` verde.

## Archivos tocados
- `src/components/ui/write-editor.tsx`
- `src/components/ui/write-editor.test.tsx`
- `progress/current.md`, `feature_list.json` (status 47 → in_progress)
- `progress/design-refs/impl-f47-*.png` (evidencia visual)
