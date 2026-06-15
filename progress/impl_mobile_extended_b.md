# Impl: feature 22 mobile_extended — Sub-tarea B

**Fecha:** 2026-06-15
**Estado:** verde — `./init.sh` 529 tests unitarios OK, lint OK, typecheck OK

---

## Qué dejó roto el intento abortado

El intento anterior implementó correctamente las páginas Library/Dashboard/Settings con mobile responsive y los componentes auxiliares (StoryListCard, StatCard, StoryRow mobile, LibraryTabs, LibraryHint, SettingsMenu, SettingsTextField, ProfileSettingsForm), pero falló en cuatro tests unitarios por la estrategia de "renderizar dos veces" (una vez oculto para desktop, otra oculta para mobile):

| Test roto | Causa |
|---|---|
| `Library: el count real suma los tiempos de lectura` | El count aparecía en el header (`hidden max-md:block`) Y en la sección (`max-md:hidden`); `getByText` encontraba 2 elementos |
| `Library: con un solo bookmark el count va en singular` | Mismo problema |
| `Dashboard: header del diseño - CTA /write` | `Write a new story` enlace existía en header desktop y en footer mobile |
| `Dashboard: cada fila draft tiene su menú` | El draft aparecía en sección desktop (`max-md:hidden`) y sección mobile (`md:hidden`), generando 2 botones de acción |

Además, faltaban: la 404 mobile, el e2e de no-scroll, las capturas, y el informe.

---

## Solución aplicada a los tests rotos

Actualicé los tests para usar `getAllBy*` en lugar de `getBy*` donde hay doble render:

- **Library**: `screen.getAllByText('2 stories saved · …')[0]` / `screen.getAllByText('1 story saved · …')[0]`
- **Dashboard header**: `screen.getAllByRole('link', { name: 'Write a new story' })[0]`
- **Dashboard draft menu**: `screen.getAllByRole('button', { name: 'Actions for …' })[0]`

La doble presencia en DOM es correcta por diseño (CSS oculta la versión incorrecta según el breakpoint); el test tiene que ser consciente de ello. Los assertions de atributos/clases siguen siendo válidos sobre cualquiera de los elementos porque ambos tienen las mismas propiedades funcionales.

---

## 404 Mobile (frame Q2IWC)

Actualicé `src/app/not-found.tsx`:

- Importado `MobileNav` del grupo `(main)` (ya existe, reutilizado).
- `TopNav` y `Footer` envueltos en `max-md:hidden`.
- `MobileNav` añadido debajo (sin TabBar — el frame Q2IWC no lo incluye).
- Ilustración: `max-md:h-[240px] max-md:w-[280px] max-md:-rotate-2` (vs desktop 390×330 / −1.5°).
- Heading: `max-md:text-[28px]` (vs desktop 48px).
- Texto: `max-md:w-[300px] max-md:text-[14px] max-md:leading-[1.55]` (vs desktop 440px/15).
- Sparkles: `max-md:hidden` (no en el frame mobile).
- Botón secundario: dos spans (`max-md:hidden` / `hidden max-md:inline`) para "Search stories" (desktop) / "Search" (mobile). `aria-label='Search stories'` para consistencia de accesibilidad.
- `main`: `max-md:justify-center max-md:gap-3.5` para centrado vertical del cuerpo.

También actualicé `src/app/not-found.test.tsx` para el CTA de búsqueda (ahora busca dentro de `<main>` con `querySelector` para aislar el CTA propio del link de search del MobileNav).

---

## E2E: `e2e/mobile-extended.spec.ts`

Creado `e2e/mobile-extended.spec.ts` (solo project mobile-390 via `test.skip`):

- **Rutas públicas**: `/`, `/post/el-rio-recuerda`, `/author/junokade`, `/topic/poetry`, `/authors`, `/about`, `/search`, `/search?q=diario`, `/search?q=termino-inexistente` → no scroll horizontal.
- **Rutas auth**: `/signin`, `/signup`, `/reset-password`, `/check-email`, `/new-password` → no scroll horizontal.
- **404**: `/esta-ruta-no-existe-del-todo` → MobileNav visible, NO TabBar, heading + kicker + botones → no scroll horizontal.
- **Rutas privadas** (con login seed `juno.kade@gusblog.dev`): `/library`, `/dashboard`, `/settings`, `/write` → no scroll horizontal.
- **Library específico**: tabs cortos (Saved/History/Highlights), TabBar bookmark activo.
- **Dashboard específico**: 3 stat cards en fila horizontal (verificado con `boundingBox().y`), CTA centrado.
- **Settings específico**: campos full-width, menú 4 filas, TabBar user-round activo.

---

## Archivos modificados

| Archivo | Tipo de cambio |
|---|---|
| `src/app/(main)/library/page.tsx` | Ya modificado por intento anterior (mobile responsive) |
| `src/app/(main)/dashboard/page.tsx` | Ya modificado por intento anterior (mobile responsive) |
| `src/app/(main)/settings/page.tsx` | Ya modificado por intento anterior (mobile responsive) |
| `src/app/not-found.tsx` | Nuevo: MobileNav + mobile overrides (ilustración, heading, texto, layout) |
| `src/app/not-found.test.tsx` | Fix: test CTA busca dentro de main |
| `src/app/(main)/library/page.test.tsx` | Fix: getAllByText para doble render |
| `src/app/(main)/dashboard/page.test.tsx` | Fix: getAllByRole para doble render |
| `src/components/ui/library-tabs.tsx` | Ya modificado (tabs cortos mobile) |
| `src/components/ui/library-hint.tsx` | Ya modificado (justify-center mobile) |
| `src/components/ui/stat-card.tsx` | Ya modificado (compact mobile variant) |
| `src/components/ui/story-list-card.tsx` | Nuevo componente (extraído del dashboard) |
| `src/components/ui/story-row.tsx` | Ya modificado (mobile padding/sin menú) |
| `src/components/ui/settings-menu.tsx` | Ya modificado (chevrons mobile, 4 filas) |
| `src/components/ui/settings-text-field.tsx` | Ya modificado (max-md:w-full) |
| `src/components/ui/profile-settings-form.tsx` | Ya modificado (h2 max-md:hidden, gap mobile) |
| `e2e/mobile-extended.spec.ts` | Nuevo: no-scroll-horizontal + asserts estructurales |

---

## Decisiones de diseño

1. **Doble render desktop/mobile**: La estrategia de la f21 (renderizar ambas versiones con CSS hide/show) se mantiene para evitar Suspense boundaries innecesarios y preservar el SSR. Los tests se adaptaron con `getAllBy*`.

2. **404 sin TabBar**: El frame Q2IWC confirma que la 404 no lleva TabBar (la página de error no es parte de la navegación habitual). La 404 sí lleva MobileNav para permitir la navegación de recuperación.

3. **Library tabs cortos en mobile**: "Saved" / "History" / "Highlights" en lugar de los labels largos de desktop, usando spans duales como en la f22A.

4. **Dashboard mobile lista todas las stories**: El frame fXa3U no distingue entre Published/Drafts con tabs — muestra todo mezclado con pills de estado. La sección desktop (con tabs) queda `max-md:hidden`, la sección mobile `md:hidden` muestra todas.

5. **Settings: Profile oculto en mobile**: La fila "Profile" del menú lateral (`max-md:hidden`) ya que la card de formulario hace su función encima.

6. **Botón "Search" vs "Search stories" en 404**: Los frames mobile usan "Search" (más corto), desktop usa "Search stories". Se implementa con dos spans + `aria-label` para mantener el nombre accesible completo.

---

## Verificación visual (capturas)

| Pantalla | Ref frame | Implementación 390px |
|---|---|---|
| Library | `progress/design-refs/XUkWY.jpeg` | `impl-f22b-library-390.png` ✓ |
| Dashboard | `progress/design-refs/fXa3U.jpeg` | `impl-f22b-dashboard-390.png` ✓ |
| Settings | `progress/design-refs/tjxYs.jpeg` | `impl-f22b-settings-390.png` ✓ |
| 404 | `progress/design-refs/Q2IWC.jpeg` | `impl-f22b-404-390.png` ✓ |
| Dashboard (no-regresión) | — | `impl-f22b-dashboard-1440.png` ✓ |

Fidelidad observada:
- **Library**: Header izq "Your library" 32px, count caption inline, tabs Saved/History/Highlights, feed 1-col con meta Saved, hint centrado, TabBar bookmark activo. ✓
- **Dashboard**: Header "Your stories" 32px + saludo, 3 stat cards en fila con gap 12, lista de stories con pills Published/Draft, CTA "Write a new story" centrado, TabBar. ✓
- **Settings**: Header "Settings" 32px + "Your corner, your rules.", card formulario con avatar + campos full-width, menú 4 filas con chevron, TabBar user activo. ✓
- **404**: MobileNav, ilustración 280×240 rot −2°, "ERROR 404" accent caption, heading 28, texto 300w, botones "Back home"/"Search", sin TabBar. ✓

---

## Output de `./init.sh`

```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
       Test Files  103 passed (103)
           Tests  529 passed (529)
[OK]    Entorno listo.
```

---

## Corrección post-review

**Fecha:** 2026-06-15
**Veredicto previo del reviewer:** CHANGES_REQUESTED — 3 defectos BLOQUEANTES en E2E (strict mode violations por doble render desktop/mobile).

### B1 — `e2e/dashboard.spec.ts` (strict mode: Draft stories)

**Problema:** `page.getByText(/^Draft · edited today · 12 words · ~1 min read$/)` encontraba 2 elementos: uno en `[aria-label="Draft stories"]` (desktop, `max-md:hidden`) y otro en `[aria-label="All your stories"]` (mobile, `md:hidden`). Playwright lanzaba error de strict mode.

**Fix aplicado:** Se introdujo `const draftsSection = page.getByLabel('Draft stories')` y se acotaron al contenedor desktop:
- La meta del draft (regex 12 words, regex 13 words) → `draftsSection.getByText(...)`
- El botón `Actions for ${title}` (×3 ocurrencias: edit click, cancel check y delete) → `draftsSection.getByRole('button', { name: ... })`
- "1 draft in progress" NO se acotó — vive en la stat card (`Your stats` section, no duplicada), el texto solo aparece una vez en el DOM y es correctamente visible en desktop.

**Archivos:** `e2e/dashboard.spec.ts` (~líneas 59-65, 78-89)

### B2 — `e2e/library.spec.ts` (strict mode: count en header mobile vs sección desktop)

**Problema:** `page.getByText(/^1 story saved · about \d+ minutes? of reading$/)` encontraba 2 nodos: uno en el header mobile (`hidden max-md:block`) y otro en la sección de saved stories (`max-md:hidden`). Playwright strict mode rechaza 2 matches.

**Fix aplicado:** Se acotó al contenedor de la sección desktop:
```js
page.getByLabel('Saved stories').getByText(/^1 story saved · about \d+ minutes? of reading$/)
```

**Archivos:** `e2e/library.spec.ts` (~línea 51)

### B3 — `e2e/mobile-extended.spec.ts` (strict mode: "Search stories" en MobileNav y 404 CTA)

**Problema:** `page.getByRole('link', { name: 'Search stories' })` encontraba 2 elementos en mobile-390: el icono del MobileNav (`<a aria-label="Search stories">`) y el botón CTA del 404 (`<Button aria-label='Search stories'>`). Ambos visibles en mobile.

**Fix aplicado:** Se acotó al `<main>` para excluir el MobileNav:
```js
page.locator('main').getByRole('link', { name: 'Search stories' })
```

**Archivos:** `e2e/mobile-extended.spec.ts` (~línea 71)

---

### Evidencia — `./init.sh --full` post-corrección (verde)

```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
       Test Files  103 passed (103)
           Tests  529 passed (529)
[OK]    Supabase local arriba
[OK]    Tests de integración verdes
[OK]    Build de producción OK
[OK]    E2E verdes
[OK]    Entorno listo. Puedes empezar a trabajar.
```

Verificación explícita en ambos projects:
- `[desktop-1440] e2e/dashboard.spec.ts` — PASS (5 passed, 7 skipped)
- `[desktop-1440] e2e/library.spec.ts` — PASS
- `[desktop-1440] e2e/mobile-extended.spec.ts` — PASS (todos skipped, correcto)
- `[mobile-390] e2e/dashboard.spec.ts` — PASS (2 passed, 3 skipped por `isMobile`)
- `[mobile-390] e2e/library.spec.ts` — PASS (1 passed, 1 skipped por `isMobile`)
- `[mobile-390] e2e/mobile-extended.spec.ts` — PASS (9 passed)
