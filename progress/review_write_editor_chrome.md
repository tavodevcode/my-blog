# Review — feature 47 `write_editor_chrome`

**Veredicto:** APPROVED

Reviewer independiente. Inspección del código real (no solo del informe del implementer),
verificación ejecutable (`./init.sh` + e2e del editor) y fidelidad visual contra los PNG de
referencia (`Mkyd0.png` / `P9L6xs.png`) y las capturas del implementer.

## Acceptance — uno por uno (con evidencia)

### A1 — Control "volver al dashboard" en desktop Y mobile, navega a `/dashboard`, usa `TransitionLink` (no `next/link`)  → [x]
- **Desktop:** back link explícito `← Dashboard` en el bloque izquierdo del header, antes del
  logo. `src/components/ui/write-editor.tsx:221-227`: `<TransitionLink href='/dashboard' ...>`
  con icono lucide `ArrowLeft` (18px) + texto "Dashboard", `font-caption text-sm
  text-text-secondary hover:text-text-primary`, `max-md:hidden` (solo-desktop).
- **Mobile:** la `X` "Close editor" reapuntada a `/dashboard`.
  `write-editor.tsx:214-220`: `<TransitionLink href='/dashboard' aria-label='Close editor'
  className='hidden text-text-primary max-md:flex'>` con `<X>` 22px.
- **TransitionLink, no next/link:** `grep "next/link"` en write-editor.tsx → 0 resultados;
  los 3 hrefs del header salen de `TransitionLink` (`/dashboard`, `/dashboard`, `/`).
  Confirmado: el back y la X usan TransitionLink (líneas 214 y 221), el logo se mantiene en
  `/` (línea 228), como pide el enunciado.
- **Test:** `write-editor.test.tsx:85-91` (back link `Dashboard` → `/dashboard`, `max-md:hidden`)
  y `:119-133` (mobile: `Close editor` → `/dashboard`, `hidden max-md:flex`).

### A2 — El avatar abre el UserMenu (f37) con las 4 entradas y accesibilidad real; BarAvatar ya no se usa  → [x]
- **UserMenu montado:** `write-editor.tsx:249-251`: `<span className='flex max-md:hidden'>
  <UserMenu name={user.name} avatarUrl={user.avatarUrl} /></span>`. Importado de
  `@/components/layout/user-menu` (línea 6). `WriteEditorUser` (líneas 35-38) ya tiene
  `name` + `avatarUrl` → shape exacto que `UserMenu` necesita; sin cambios de props ni de page.
- **4 entradas + a11y:** `src/components/layout/user-menu.tsx` (componente f37 reutilizado):
  Dashboard `/dashboard` (78-85), Your Library `/library` (86-93), Settings `/settings`
  (94-101), Sign out submit (102-110); `role=menu` (74), `role=menuitem` en cada entrada,
  `aria-haspopup='menu'`/`aria-expanded` en el botón (52-53), cierre por `pointerdown` fuera
  (29-34) y `Escape` (35-37).
- **BarAvatar eliminado:** `grep -rn "BarAvatar" src/` → 0 resultados. El import de `Avatar`
  (que solo usaba BarAvatar) también se eliminó (`grep "import.*Avatar" write-editor.tsx` → 0).
  Sin imports muertos.
- **Test:** `write-editor.test.tsx:93-117` abre el menú y verifica las 4 `menuitem` con sus
  href y que Esc lo cierra. El resto de la a11y (click-fuera, cierre al click, monograma sin
  avatar) está cubierto por `user-menu.test.tsx` (f37) **reutilizado, no duplicado**.

### A3 — No se rompe el layout `(editor)` ni el flujo Write/Preview (f44) ni el form; fidelidad coherente con Mkyd0/P9L6xs (light+dark)  → [x]
- **Layout intacto:** no se tocó `src/app/(editor)/layout.tsx` ni `write/page.tsx` (diff de la
  feature solo toca `write-editor.tsx` + su test). El chrome de navegación vive dentro del
  editor, como indica el explore.
- **Flujo Write/Preview (f44):** el e2e `modo Preview` pasa en desktop (ver abajo); los tests
  RTL del toggle, preview seguro y persistencia del body siguen verdes (`write-editor.test.tsx`
  374-463). Date picker (f45), visibility (f40) y publish date (f41) intactos (sus tests
  verdes). Sin cambios de modelo de datos ni server actions.
- **Fidelidad visual (ver sección dedicada):** coherente con Mkyd0/P9L6xs en light y dark.

### A4 — Cero hex fuera de globals.css; tests RTL del editor actualizados; UserMenu reutilizado no duplicado  → [x]
- **Cero hex:** `./init.sh` paso 5 `[OK] Cero literales hex fuera de globals.css`; `grep` hex
  en write-editor.tsx → 0.
- **Tests del editor actualizados:** back link → `/dashboard` (test nuevo), UserMenu montado
  con sus 4 entradas (test nuevo), X mobile → `/dashboard` (test actualizado), `vi.mock` de
  `@/lib/actions/auth.signOut` añadido para poder montar el UserMenu.
- **UserMenu reutilizado:** se monta el MISMO componente que TopNav/MobileNav; `user-menu.test.tsx`
  no se duplica.

## Fidelidad visual (feature de UI)
**APROBADA**

Sin MCP Pencil en esta sesión; comparación contra los PNG de referencia en disco
(`progress/design-refs/Mkyd0.png` desktop, `P9L6xs.png` mobile) y las capturas Playwright del
implementer (`impl-f47-*.png`), inspeccionadas con Read (píxeles, no la palabra del implementer).

- **Frame desktop comparado:** Editor Bar de `Mkyd0.png` vs `impl-f47-desktop-light.png` /
  `impl-f47-desktop-dark.png` a 1440.
  - El back link `← Dashboard` es la EXTENSIÓN declarada (igual criterio que el UserMenu de la
    f37, sin frame de dropdown): maquetado discreto (caption, text-secondary) a la izquierda,
    no compite con el logo. Composición del resto fiel: `gusblog` + `Draft` a la izquierda;
    `Save draft` (secondary) + `Publish` (primary terracota) a la derecha; sidebar Story
    settings (tags, visibility, date picker, contadores), tabs Write/Preview y dropzone fieles.
  - El avatar/UserMenu a la derecha es la extensión f47. `impl-f47-desktop-light-menu.png` /
    `*-dark-menu.png`: dropdown anclado bajo el avatar sobre `surface-card` con sombra crayon
    y las 4 entradas — reproduce el UserMenu del TopNav.
  - Dark: back link, logo, botones, entradas y surfaces con contraste correcto; nada roto.
- **Frame mobile comparado:** `P9L6xs.png` vs `impl-f47-mobile-light.png` / `*-dark.png` a 390.
  - `X` arriba-izquierda + `Draft` centrado + `Publish` a la derecha; M Toolbar fija inferior.
    Idéntico al ref (el único cambio es el destino de la `X`, invisible en captura, verificado
    por test). Sin avatar en la barra mobile (UserMenu `max-md:hidden`), fiel al frame que no
    lo dibuja. Sin scroll horizontal.
- **Desviaciones:** ninguna evidente más allá de las extensiones declaradas (back link +
  avatar/UserMenu), aceptadas con el mismo criterio que el UserMenu de la f37.

## Verificación ejecutable (corrida por el reviewer)

### `./init.sh` (rápido) → VERDE
```
[OK] feature_list.json válido (49 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes — Test Files 128 passed (128), Tests 745 passed (745)
[OK] Entorno listo.
```
Nº de unit tests: **745** (128 files).

### E2E del editor — `pnpm exec playwright test e2e/write.spec.ts` → VERDE
```
Running 6 tests using 5 workers
✓ [desktop-1440] signin → /write → draft → topic → cover → publish → visible en el feed (3.1s)
✓ [desktop-1440] modo Preview (f44): escribir con formato → Preview coincide → publicar → /post coincide (3.2s)
✓ [desktop-1440] usuario anónimo en /write es redirigido a /signin (1.1s)
✓ [mobile-390]   usuario anónimo en /write es redirigido a /signin (945ms)
2 skipped — los 2 flujos mobile que usan la sidebar Story settings (solo-desktop por P9L6xs,
            skip preexistente vía test.skip(isMobile, ...), NO regresión)
4 passed (4.1s)
```
Supabase local arriba durante la corrida. Sin regresión del flujo Write/Preview/publish ni del
redirect anónimo. Ningún locator del spec dependía del avatar/logo viejo.

## Inspección de código real (no solo el informe)
- UserMenu recibe `{name, avatarUrl}` (write-editor.tsx:250); `WriteEditorUser` tiene ese shape (35-38). OK.
- Back link usa `TransitionLink` con `href='/dashboard'` (221-227); X mobile `TransitionLink href='/dashboard'` (214-220). OK.
- Sin imports muertos: `BarAvatar` eliminado (0 refs), `Avatar` no se importa ya en el editor. `next/link` no aparece. OK.
- Sin hex en write-editor.tsx. OK.

## Cambios requeridos
Ninguno.

## Archivos relevantes (rutas absolutas)
- /Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/write-editor.tsx
- /Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/write-editor.test.tsx
- /Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/layout/user-menu.tsx
- /Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/layout/user-menu.test.tsx
- /Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/e2e/write.spec.ts
