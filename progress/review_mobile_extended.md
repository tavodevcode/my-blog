# Review — feature 22 mobile_extended

**Veredicto:** CHANGES_REQUESTED

**Fecha:** 2026-06-15
**Reviewer:** agent reviewer

---

## Checkpoints

- C1: [x] Arnés completo (AGENTS.md, init.sh, feature_list.json, progress/current.md, docs/*, .husky/pre-commit, ./init.sh exit 0)
- C2: [x] Un solo feature `in_progress` (f22). Estado coherente con progress/current.md.
- C3: [x] Capas respetadas: ui/ puro, layout/ sin fetching, lib/ para datos, app/ compone. Cero hex fuera de globals.css (verificado por init.sh). Cero imports directos de @supabase/supabase-js en componentes. Sin console.log ni TODOs huérfanos. Solo pnpm-lock.yaml.
- C4: [ ] Tests E2E rotos — ver "Defectos" abajo. 529 unit tests verdes; tests de integración verdes tras db:reset.
- C5: [ ] progress/history.md no revisado (fuera del alcance de esta sesión); feature no cerrada aún (correcto: en_progress).

---

## Resultado de ./init.sh y ./init.sh --full

### ./init.sh
```
[OK]  Cero literales hex fuera de globals.css
[OK]  pnpm lint limpio
[OK]  Typecheck limpio
[OK]  Tests unitarios verdes
      Test Files  103 passed (103)
          Tests  529 passed (529)
[OK]  Entorno listo.
```
**Verde.**

### ./init.sh --full (tras pnpm db:reset)
```
[OK]  Supabase local arriba
[OK]  Tests de integración verdes
[OK]  Build de producción OK
[FAIL] E2E rotos:
  3 failed
  [desktop-1440] e2e/dashboard.spec.ts:59
  [desktop-1440] e2e/library.spec.ts:51
  [mobile-390]   e2e/mobile-extended.spec.ts:71
  18 skipped / 61 passed
```
**Rojo. 3 E2E fallando.**

Nota: la primera ejecución de `./init.sh --full` también falló con un test de integración (`get-session-profile.int.test.ts`) por deriva de DB (el seed resetea el avatar de saralowe pero la DB tenía el valor de un test de settings previo). Tras `pnpm db:reset` la integración pasó verde, confirmando que la causa es un test con valor hardcodeado que depende del estado limpio de la DB. Este defecto es pre-existente a la f22 (el test fue escrito en la f8); se reporta como contexto, no como regresión de esta feature.

---

## Defectos encontrados

### BLOQUEANTE B1 — Strict mode: `dashboard.spec.ts:59` falla en desktop-1440

**Archivo:** `e2e/dashboard.spec.ts:59`
**Locator:** `page.getByText(/^Draft · edited today · 12 words · ~1 min read$/)`
**Error:** strict mode violation — el texto aparece en 2 nodos del DOM: uno dentro de `[aria-label="Draft stories"]` (sección desktop, `max-md:hidden`) y otro dentro de `[aria-label="All your stories"]` (sección mobile, `md:hidden`). En desktop ambas clases están presentes en el DOM; Playwright encuentra 2 elementos en modo estricto.

**Causa raíz:** la f22B implementó correctamente el doble render desktop/mobile en `dashboard/page.tsx`, y actualizó los tests unitarios (`getAllBy*`), pero no actualizó el E2E de dashboard que usa locators no acotados que resuelven a múltiples elementos con la nueva estructura DOM.

**Corrección requerida:** en `e2e/dashboard.spec.ts`, scoping de los asserts de la sección Drafts al contenedor desktop:
```
// Línea 59 — acotar al contenedor desktop:
const draftsSection = page.getByLabel('Draft stories')
await expect(draftsSection.getByText(/^Draft · edited today · 12 words · ~1 min read$/)).toBeVisible()
// Línea 60:
await expect(draftsSection.getByText('1 draft in progress')).toBeVisible()
// Líneas 76 (segunda comprobación):
await expect(page.getByLabel('Draft stories').getByText(/^Draft · edited today · 13 words/)).toBeVisible()
```
También el locator de línea 63 (`Actions for ${title}`) puede afectarse si el botón de acción aparece en ambas secciones; debería acotarse al contenedor desktop igualmente.

### BLOQUEANTE B2 — Strict mode: `library.spec.ts:51` falla en desktop-1440

**Archivo:** `e2e/library.spec.ts:51`
**Locator:** `page.getByText(/^1 story saved · about \d+ minutes? of reading$/)`
**Error:** strict mode violation — el texto del count aparece en 2 nodos: uno en `<header>` (`.hidden ... max-md:block`, visible solo en mobile) y otro en la sección de saved stories (`max-md:hidden`, visible solo en desktop). En el DOM de JSDOM (y en Playwright con viewport desktop) ambos están presentes; el elemento del header tiene `hidden` pero Playwright igual lo encuentra como 2 matches en modo estricto.

**Causa raíz:** la f22B implementó el count del header mobile (`hidden max-md:block`) sobre la lógica existente de library. El E2E de library (f17, desktop) no fue actualizado para acotar al elemento visible.

**Corrección requerida:** en `e2e/library.spec.ts:49-51`:
```
await expect(
  page.getByLabel('Saved stories').getByText(/^1 story saved · about \d+ minutes? of reading$/)
).toBeVisible()
```

### BLOQUEANTE B3 — Strict mode: `mobile-extended.spec.ts:71` falla en mobile-390

**Archivo:** `e2e/mobile-extended.spec.ts:71`
**Locator:** `page.getByRole('link', { name: 'Search stories' })`
**Error:** strict mode violation — en la 404 mobile hay DOS elementos con ese nombre accesible:
  1. El icono de búsqueda del MobileNav (`<a aria-label="Search stories">` en `mobile-nav.tsx:154`)
  2. El botón secundario del 404 (`<Button aria-label='Search stories'>` en `not-found.tsx:93`)
Ambos son visibles en mobile-390, por lo que Playwright lanza error en modo estricto.

**Causa raíz:** el test creado en la f22B aserta `link { name: 'Search stories' }` sin acotar al contexto del `<main>`, y el MobileNav tiene el mismo nombre accesible en el icono de búsqueda. El propio código del 404 es correcto (el `aria-label='Search stories'` en el Button es necesario para describir el CTA al lector de pantalla), pero el test no está acotado.

**Corrección requerida:** en `e2e/mobile-extended.spec.ts:71`:
```
// Antes (línea 71):
await expect(page.getByRole('link', { name: 'Search stories' })).toBeVisible()
// Después (acotar al main para excluir el MobileNav):
await expect(page.locator('main').getByRole('link', { name: 'Search stories' })).toBeVisible()
```

---

## Residuos del intento abortado

No se encontraron residuos del intento abortado en el código fuente (sin componentes duplicados, sin imports muertos, sin archivos `.tmp`/`.log` en src/). El informe `impl_mobile_extended_b.md` documenta correctamente los 4 tests unitarios que se repararon con `getAllBy*`. Los propios tests unitarios pasan verdes (529/529). El único problema es que los E2E de dashboard y library (escritos en features anteriores) no fueron actualizados para acotar sus locators tras la introducción del doble render.

---

## Fidelidad visual (muestreo 8 pantallas: A×4 + B×4)

### Sub-tarea A

| Frame Pencil | Impl 390px | Veredicto |
|---|---|---|
| `tC60Z.jpeg` — Author Profile | `impl-f22a-author-390.png` | **FIEL** — MobileNav, avatar crayon ~92px centrado, nombre Playfair 30, tagline 2 líneas centrado, stats row, Follow+Message en fila, tabs Stories/About/Saved con underline, feed 1 col, "Show all N stories", TabBar user-round activo. |
| `E4IT27.jpeg` — About | `impl-f22a-about-390.png` | **FIEL** — kicker "ABOUT GUSBLOG" 11px, título 32 centrado 2 líneas, intro 14px, plate full-width h-200 rot −1.5°, values en filas con mark+texto, numbers 3 col (2400/18k/1), "Pull up a chair" + "Start writing" solo (sin Read stories). |

### Sub-tarea B

| Frame Pencil | Impl 390px | Veredicto |
|---|---|---|
| `XUkWY.jpeg` — Library | `impl-f22b-library-390.png` | **FIEL** — "Your library" 32px, count caption inline, tabs Saved/History/Highlights, feed 1 col con meta Saved, hint centrado, TabBar bookmark activo. |
| `fXa3U.jpeg` — Dashboard | `impl-f22b-dashboard-390.png` | **FIEL** — "Your stories" 32px + saludo 13px, 3 stat cards compactas en fila (cifra+label sin icono/delta), lista única Published+Draft mezclados con pills, CTA centrado, TabBar write activo. |
| `tjxYs.jpeg` — Settings | `impl-f22b-settings-390.png` | **FIEL** — "Settings" 32px + sub, card formulario con avatar+campos full-width (Display name/Username/Bio/Email), menú 4 filas con chevron (Account/Notifications/Newsletter/Sign out; Profile oculto), TabBar user-round activo. Diferencia menor aceptable: el frame muestra USERNAME como campo mientras la impl también lo muestra (correcto, es el mismo diseño). |
| `Q2IWC.jpeg` — 404 | `impl-f22b-404-390.png` | **FIEL** — MobileNav, ilustración ~280×240 rot −2°, "ERROR 404" caption accent, heading 28px, texto 300w centrado, botones "Back home"/"Search", sin TabBar. |

**Conclusión fidelidad visual: APROBADA** en los 8 frames muestreados. El único gap visual observado en la comparación del Author Profile (impl-f22a vs tC60Z) es la ausencia de sparkles decorativos en mobile, que el implementador documentó como decisión correcta (los sparkles en posiciones absolutas 420/990px causarían scroll horizontal).

---

## No regresión desktop 1440

Verificado por:
1. `./init.sh` verde (lint, typecheck, unit tests).
2. Build de producción OK.
3. 4 capturas 1440 del implementer (`impl-f22a-*-1440.png`) confirman que las pantallas públicas mantienen su layout desktop (featured+tabs Topic, grid 3 col Authors, sparkles/about-card Author Profile).
4. `impl-f22b-dashboard-1440.png` confirma no-regresión del dashboard desktop.

---

## Cambios requeridos

1. **`e2e/dashboard.spec.ts:59`** — Acotar el locator de la meta del draft al contenedor desktop `getByLabel('Draft stories')`:
   ```js
   await expect(page.getByLabel('Draft stories').getByText(/^Draft · edited today · 12 words · ~1 min read$/)).toBeVisible()
   ```
   Aplicar el mismo scoping en línea 60 (`1 draft in progress`) y línea 76 (comprobación del draft de 13 palabras). Revisar también si el locator de `Actions for ${title}` (línea 63) necesita acotarse al contenedor desktop.

2. **`e2e/library.spec.ts:51`** — Acotar el locator del count al contenedor del cuerpo de la sección (no el header mobile):
   ```js
   await expect(
     page.getByLabel('Saved stories').getByText(/^1 story saved · about \d+ minutes? of reading$/)
   ).toBeVisible()
   ```

3. **`e2e/mobile-extended.spec.ts:71`** — Acotar la búsqueda del link "Search stories" al `<main>` para excluir el icono del MobileNav:
   ```js
   await expect(page.locator('main').getByRole('link', { name: 'Search stories' })).toBeVisible()
   ```

---

## Re-revisión — 2026-06-15

**Veredicto: APPROVED**

### Verificación de fixes

**B1 — `e2e/dashboard.spec.ts`**
Fix sólido. Línea 60 introduce `const draftsSection = page.getByLabel('Draft stories')`. Todas las aserciones sobre el texto del draft (líneas 61, 79) y los botones `Actions for ${title}` (líneas 66, 82, 90) se acotaron a `draftsSection`. La aserción de `1 draft in progress` (línea 63) se dejó correctamente sin acotar: vive en la sección `Your stats` (no duplicada). El CTA `Write a new story` (línea 47) queda sin acotar también correctamente: el test usa `isMobile` skip, por lo que en desktop-1440 solo el header desktop renderiza ese link.

**B2 — `e2e/library.spec.ts`**
Fix sólido. Líneas 50-52 acotadas a `page.getByLabel('Saved stories').getByText(/^1 story saved · .../)`. El resto de aserciones no fue alterado innecesariamente.

**B3 — `e2e/mobile-extended.spec.ts`**
Fix sólido. Línea 72 usa `page.locator('main').getByRole('link', { name: 'Search stories' })`. Excluye el icono del MobileNav (que está fuera de `<main>`) sin necesidad de degradar ningún aria-label de producción.

### Código de producción — sin degradación

Se confirmó que ningún aria-label de producción fue eliminado o rebajado para hacer pasar los tests. Los atributos `aria-label="Draft stories"` (sección desktop de dashboard) y `aria-label="Saved stories"` (sección library desktop) ya existían como parte del diseño accesible y siguen en su lugar. El `locator('main')` en B3 es una restricción puramente del lado del test.

### Resultado de `./init.sh` y `./init.sh --full`

`./init.sh`
```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
       Test Files  103 passed (103)
           Tests  529 passed (529)
[OK]    Entorno listo.
```
Verde.

`./init.sh --full`
```
[OK]    Supabase local arriba
[OK]    Tests de integración verdes
[OK]    Build de producción OK
[OK]    E2E verdes
[OK]    Entorno listo. Puedes empezar a trabajar.
```
Verde — 0 E2E fallando en ninguno de los dos projects (desktop-1440, mobile-390).

### Fidelidad visual

No se repitió el muestreo completo (ya aprobado en la pasada anterior). Los 3 archivos corregidos son exclusivamente specs E2E; no se tocó código de producción ni CSS, por lo que no hay riesgo de regresión visual.

### Checkpoints actualizados

- C4: [x] E2E verdes — los 3 bloqueantes (B1/B2/B3) corregidos y verificados con `./init.sh --full`.
