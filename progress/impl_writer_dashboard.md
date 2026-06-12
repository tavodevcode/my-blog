# Implementación — Feature 18 `writer_dashboard` (/dashboard, frame Vspox)

> Implementer, 2026-06-12. Fuente de verdad de diseño:
> `progress/explore_writer_dashboard.md` + `progress/design-refs/Vspox.jpeg`
> (sin MCP pencil en esta sesión). Las 10 decisiones vinculantes del leader
> se siguieron todas; no hubo desviaciones nuevas.

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `supabase/migrations/20260612090000_writer_bookmark_counts.sql` | **Única pieza no prevista explícitamente en el explore, pero necesaria para su decisión 1**: la RLS de `bookmarks` es `select_own` (privacidad del lector), así que el autor NO puede contar los bookmarks recibidos con un select. Función `get_my_bookmark_counts()` security definer, **sin parámetros** (solo `auth.uid()`), que devuelve SOLO counts agregados por post (jamás `user_id`); `revoke` a anon/public, `grant execute` a authenticated. Aplicada con `supabase migration up` (sin reset). |
| `src/lib/queries/get-writer-stories.ts` (+ `.int.test.ts`) | Stories del usuario de sesión (published + drafts) con claps embebidos (`claps (count)` sumados) y bookmarks vía la RPC. **2 requests batch, sin N+1.** Anónimo → `[]`. 6 int tests: counts exactos con usuarios desechables, privacidad (otro usuario no ve drafts/bookmarks del autor; RPC bloqueada a anon). |
| `src/lib/writer-stats.ts` (+ `.test.ts`) | Derivados puros sobre esa lista única (stats, tabs y filas siempre consistentes): `computeWriterStats` (published, drafts, Σ claps, Σ bookmarks, stories distintas con cada uno), `parseDashboardTab` (`?tab=drafts`, lo demás cae a published) y `storiesForTab` (published por `published_at` desc; drafts por `updated_at` desc; no muta). |
| `src/lib/story-meta.ts` (+ `.test.ts`) | Metas de fila 100% reales (decisión 4): published → `Published · Jun 6 · 12 claps · 3 bookmarks`; draft → `Draft · edited yesterday · 412 words · ~2 min read` (sobre `content` con `wordCount`/`readingTimeMinutes` y `updated_at` con `formatEditedLabel`). Singular/plural correcto. |
| `src/lib/actions/posts-core.ts` (+ `.int.test.ts`) | `deleteDraftRow`: delete con doble cinturón — filtro `status='draft'` (jamás un published, ni propio) + RLS `posts_delete_own` (jamás ajeno); 0 filas → `false`. Patrón engagement-core (f11) para que la integración lo ejercite sin runtime de Next. 3 int tests: borra draft propio; NO borra published propio; NO borra draft ajeno. |
| `src/lib/queries/get-draft-for-edit.ts` (+ `.int.test.ts`) | Carga de draft PROPIO para `/write?draft=` con topics embebidos. `null` para: uuid malformado (validado antes del cast 22P02 de Postgres), inexistente, ajeno (RLS + `eq(author_id)`), published o sin sesión. 4 int tests. |
| `src/components/ui/stat-card.tsx` (+ test) | Stat Card de Vspox: surface-card + grano, radius-xl, shadow-featured, padding [24,28]; número Playfair 36/700 + icono 20 accent (nodo `aria-hidden` por props), label Geist 13 secondary, delta Geist 12 accent **opcional** (si no hay dato, no se renderiza línea). |
| `src/components/ui/dashboard-tabs.tsx` (+ test) | Tabs del repo pero FUNCIONALES (decisión 3): `Published (N)` → `/dashboard` y `Drafts (N)` → `/dashboard?tab=drafts` como `<Link>` con `aria-current`; "Archived" presentacional muted (no existe en `post_status`); rule border-subtle. |
| `src/components/ui/story-row.tsx` (+ test) | Fila server de la Story List: padding [18,28], gap 16, título Playfair 19/700 truncado + meta real (story-meta), pill de estado y el menú (única isla client). |
| `src/components/ui/story-row-menu.tsx` (+ test, 8 tests) | Row More real (decisión 5): trigger ellipsis 18 muted con `aria-haspopup/aria-expanded`; menú `role=menu` — published: "View story" → `/post/[slug]`; draft: "Edit draft" → `/write?draft=` + "Delete draft" → confirmación inline `role=alertdialog` con Delete/Cancel (**sin window.confirm**); Escape y pointerdown fuera cierran (patrón UserMenu f8); error de la action inline con `role=alert`; pending deshabilita. |
| `src/app/(main)/dashboard/page.tsx` (+ test, 9 tests) | Server Component. Cinturón `getSessionProfile` → `redirect('/signin')` (+ middleware f8, que ya cubría `/dashboard`). Header [52,120,32,120] space-between: "Your stories" Playfair 44 + saludo real (decisión 2: `Hello {nombre de pila} — your words have N claps and counting.`, Σ real) + Button primary 186×42 → `/write`. 3 stat cards reales: stories published (delta `N draft(s) in progress`), claps received y bookmarks received (delta `across N stories` **solo si N>0**; iconos feather/hand-heart/bookmark). Tabs `?tab=`. List Card (surface-card + grano + sombra, padding [8,0]) con filas y dividers inset [0,28]; vacíos honestos `No published stories yet.` / `No drafts yet.` (decisión 9). Footer heredado de (main) (decisión 8). |
| `e2e/dashboard.spec.ts` | Anónimo → `/signin` (ambos viewports). Flujo desktop con usuario e2e nuevo por run: dashboard a cero (saludo `0 claps`, tabs `(0)`, vacío) → CTA → `/write` → draft de 12 palabras → `Drafts (1)` con meta `Draft · edited today · 12 words · ~1 min read` → "Edit draft" reabre `/write?draft=` con título/cuerpo precargados → editar y guardar actualiza el MISMO draft (count sigue 1, meta pasa a 13 words) → "Delete draft": **Cancel no borra**, confirmar borra → fila fuera, `Drafts (0)`, `No drafts yet.`, persistente tras reload. + `/write?draft=` con uuid inexistente → 404 honesto. El draft se borra al final: re-ejecutable sin db:reset. |

## Archivos modificados

- `src/lib/supabase/database.types.ts`: regenerado (`supabase gen types
  typescript --local` + `lint --fix`) — añade la RPC tipada.
- `src/lib/actions/posts.ts`: nueva action `deleteDraft(postId)` →
  `DeleteDraftResult` tipado; envuelve `deleteDraftRow` con auth
  (anónimo → `/signin`) + `revalidatePath('/dashboard')`; error honesto si
  no se borró nada.
- `src/app/(editor)/write/page.tsx` (+ test, +2 tests): lee
  `searchParams.draft`, carga vía `getDraftForEdit` y pasa `initialDraft`;
  id inválido/ajeno/published → `notFound()` (decisión 6).
- `src/components/ui/write-editor.tsx` (+ test, +2 tests): prop opcional
  `initialDraft` (id, title, body, cover, topics) que precarga los estados
  controlados; el hidden `draftId` arranca con `saveState.draftId ??
  initialDraft?.id ?? ''` para que Save/Publish actualicen en vez de crear.
  Flujo f10 sin initialDraft intacto (test explícito).
- `src/lib/saved-date.ts` (+ test): el relativo de la f17 extraído a
  `relativeDayLabel` (outputs idénticos para `formatSavedLabel`, sus tests
  no cambian) + `formatEditedLabel` para drafts.
- `src/lib/reading-time.ts` (+ test): `wordCount` exportado (lo usan la
  meta de drafts y `readingTimeMinutes` por dentro).
- `src/components/ui/tag-pill.tsx` (+ test): tone `muted`
  (bg-surface-secondary) para el pill "Draft" de Vspox — mismo patrón de
  extensión que `featured`.
- `progress/current.md`: bitácora en tiempo real.

## Decisiones (todas dentro de los mandatos del explore)

1. **Migración nueva** (ver tabla): única forma de cumplir "bookmarks
   recibidos" del acceptance sin debilitar la privacidad de `bookmarks`
   (la alternativa — policy que expone filas con `user_id` al autor —
   filtraría QUIÉN te guarda; la función solo devuelve cuántos).
2. **Stats derivadas de la lista única** (`computeWriterStats` sobre
   `getWriterStories`): stats, counts de tabs y metas de fila salen de los
   mismos datos → imposible que se desincronicen (foco de review del
   leader) y cero queries duplicadas.
3. Saludo del header: `Hello {pila} — your words have N claps and
   counting.` — copy con dato real, honesto incluso con 0.
4. Deltas de las cards: `N draft(s) in progress` siempre (0 es un dato
   real); `across N stories` solo con N>0 (un "across 0 stories" no
   aporta; decisión 1 del explore permite omitir).
5. **Cancel cierra el popover entero** (bug de UX cazado por el E2E: si
   Cancel volvía al menú con `open=true`, el siguiente click del trigger
   lo cerraba por el toggle). Test unit + e2e lo fijan.
6. El e2e usa `Drafts (1)`/`(0)` como locator: verifica count y navegación
   de una vez.

## Verificación (números)

- `./init.sh` → **verde** (lint, typecheck, hex-check, **76 files / 401
  unit tests**; antes 69/355 → +7 files / +46 tests).
- `pnpm test:int` → **25 files / 104 tests verdes** (antes 22/92; +13
  tests nuevos: writer-stories 6, draft-for-edit 4, posts-core 3).
- `pnpm e2e dashboard.spec.ts` → 4 passed / 2 skipped (mobile del flujo,
  responsive llega en f21).
- `pnpm e2e` (suite completa) → **42 passed / 18 skipped** (antes 38/16;
  +4/+2 son los nuevos), cero regresiones.
- `pnpm test:int` **re-ejecutado TRAS los e2e, sin db:reset** → verde
  (25/104): los usuarios e2e desechables no contaminan.
- Migración aplicada con `supabase migration up` (sin reset; `db reset`
  sigue reconstruyendo todo desde cero al incluirla en `migrations/`).

## Fidelidad visual (vs `progress/design-refs/Vspox.jpeg`)

Captura real: `progress/design-refs/impl-f18-dashboard.png` (junokade —
4 published + 1 draft + 20 claps del seed — full-page 1440 contra el dev
de :3000; **no** se tocó el servidor del usuario, patrón f16/f17).

- Estructura idéntica: Nav → header space-between ("Your stories"
  Playfair 44 + sub secondary | botón crayon primary "Write a new story")
  → 3 stat cards (número Playfair grande + icono accent arriba-derecha +
  label caption + delta accent) → tabs con underline accent en el activo
  y Archived muted → List Card con filas título Playfair 19 + meta muted,
  pill a la derecha y ellipsis, dividers inset.
- Tokens token a token: surface-card + grano y shadow-featured en cards,
  accent-primary en iconos/underline/deltas, accent-secondary en el pill
  Published, surface-secondary en el pill Draft, muted en metas/tabs
  inactivos. Cero hex nuevos fuera de globals.css.
- Diferencias esperadas y documentadas: números/textos reales del seed en
  vez de los fake del frame (12,418 views/96 hours/followers no existen —
  decisiones 1/2/4 del explore); labels de cards "stories published /
  claps received / bookmarks received"; tercera card sin delta (juno tiene
  0 bookmarks recibidos: omisión honesta); Footer presente (decisión 8);
  el badge circular abajo-izquierda de la captura es el overlay de
  Next dev, no parte de la app.

Pendiente del reviewer: `./init.sh --full` + captura propia + veredicto
en `progress/review_writer_dashboard.md`.
