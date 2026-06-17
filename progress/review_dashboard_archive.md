# Review — feature 46 `dashboard_archive`

**Veredicto: APPROVED**

Worktree: `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831`
Rama: `claude/suspicious-bhaskara-67f831`
Revisor: reviewer. Verificación independiente — DB reseteada, RLS leída de la DB real,
int-tests + `./init.sh --full` reproducidos, fallo e2e mobile reproducido y medido píxel a píxel.

---

## Checklist por acceptance (evidencia archivo:línea + git/DB)

### Acceptance 1 — Migración aditiva + database.types.ts regenerado  → CUMPLE
- **Migración nueva, no toca previas**: `supabase/migrations/20260616150000_dashboard_archive.sql`
  (archivo `??` nuevo en git status). Las 5 migraciones previas intactas (git status no
  las lista). `add column archived_at timestamptz;` (nullable, sin default → 0 backfill).
- **`pnpm db:reset` aplica las 6 migraciones limpio** (reproducido): aplica
  `...140000_cover_image_upload.sql` → `...150000_dashboard_archive.sql` sin error.
- **Columna en la DB real**: `\d public.posts` → `archived_at | timestamp with time zone` nullable.
- **`database.types.ts` regenerado y committeado** (`M` en git): `archived_at: string | null`
  en Row (`:141`), Insert (`:156`), Update (`:171`). El diff es puramente aditivo.

### Acceptance 2 — Policy RLS de select reescrita (la barrera dura)  → CUMPLE
- **SQL de la migración** (`...150000:...`): `drop policy ...; create policy
  posts_select_published_or_own ... using ((select auth.uid()) = author_id or (status =
  'published' and published_at <= now() and archived_at is null))`. Patrón f41 (drop+create).
- **Verificado en la DB real** (`pg_get_expr` sobre `pg_policy`):
  `(((SELECT auth.uid()) = author_id) OR ((status='published') AND (published_at<=now())
  AND (archived_at IS NULL)))`. La rama pública exige `archived_at IS NULL`; el dueño
  (`auth.uid() = author_id`) ve TODO lo suyo (drafts, programados, archivados).
- **Cruce con int-test** (`dashboard-archive.int.test.ts`):
  - `:157-169` — anon NO lee el archivado por slug: `getPostBySlug` → null Y **lectura
    cruda directa** (`anon.from('posts').select('slug').eq('slug', archivedSlug)`) → null.
    Esto prueba que oculta la POLICY, no solo el filtro de query. Es el test clave de la RLS.
  - `:171-175` — anon SÍ lee el activo por slug.
  - `:177-181` — el DUEÑO (sesión auth) SÍ lee su archivado por slug.
  - `:183-192` — el DUEÑO ve su archivado en lectura cruda de sus posts (dashboard).
- **Published/Drafts del dashboard excluyen archivados**: `writer-stats.ts:32-43`
  (`computeWriterStats` deriva sobre `active = stories.filter(isActive)`, `isActive =
  archived_at === null`); `storiesForTab:67-74` (published/drafts filtran `isActive && status`).
  RTL: `page.test.tsx:186` ("?tab=archived lista solo archivados; Published/Drafts los excluyen").

### Acceptance 3 — TODAS las superficies públicas + sitemap excluyen archivados  → CUMPLE
Tabla de completitud abajo. Int-test gemelo de visibility presente y verde.

### Acceptance 4 — Dashboard funcional + RTL actualizados (Archived ya no inerte)  → CUMPLE
- `parseDashboardTab` (`writer-stats.ts:49-54`) reconoce `'archived'` (antes lo mapeaba a
  `'published'`). RTL: `writer-stats.test.ts:106` `parseDashboardTab('archived') === 'archived'`.
- `DashboardTabs` (`dashboard-tabs.tsx:60-64`): Archived es `TabLink` real
  (`/dashboard?tab=archived`, `archivedCount`). El `<span>` muerto desapareció. RTL:
  `dashboard-tabs.test.tsx:14-16,37-43` (link real + activo con underline accent + aria-current).
- Kebab `StoryRowMenu` (`story-row-menu.tsx:141-149`): `<button role='menuitem'>` con
  `useTransition` (`handleArchiveToggle:84-96`). "Archive" si `archived_at === null`,
  "Unarchive" si no. **Sin confirm** (a diferencia de Delete draft que usa `role=alertdialog`).
  Error inline `role='alert'` (`:150-152`); el menú NO se cierra en error (return temprano
  `:90-92`). RTL: `story-row-menu.test.tsx:53-126` (Archive en draft/published activo,
  Unarchive en archivada, mutuamente excluyentes, llaman a la action correcta, sin confirm,
  error inline).
- Server Actions (`posts.ts:282-306`): `archivePost`/`unarchivePost` delegan en `setArchived`
  (auth `getUser` → `redirect('/signin')`, `revalidatePath('/dashboard')` +
  `revalidatePath('/', 'layout')`, error tipado). Núcleo `setPostArchived`
  (`posts-core.ts:83-97`): `update({archived_at}).eq('id').select('id').maybeSingle()`,
  `data !== null` (RLS impide ajenos → null honesto). Molde de `deleteDraftRow`.
- Stats NO cuentan archivados: `computeWriterStats` deriva claps/bookmarks/published/drafts
  sobre `active`; `archived` cuenta los archivados (`writer-stats.ts:35-41`). Decisión registrada.
- Test que congelaba el tab inerte SUSTITUIDO: `page.test.tsx:178` ("Archived es un tab real
  (f46)") reemplaza el viejo "Archived queda presentacional".
- Mobile (`page.tsx:81`): `mobileStories = stories.filter(archived_at === null)` — los
  archivados no se cuelan en la lista mobile (sin kebab/tabs para gestionarlos).
- **E2E** (`dashboard.spec.ts:105-171`): publicar → Archive desde kebab → sale de Published
  (count 0) y del feed (home) → entra en Archived → Unarchive la devuelve a Published y al
  feed. Skipped en mobile (kebab/tabs solo-desktop). Verde en mi `./init.sh --full`.
- Fidelidad visual: abajo.

### Acceptance 5 — Cero hex fuera de globals.css + ./init.sh --full verde  → CUMPLE
- `grep -rE "#[0-9a-fA-F]{3,8}" src --include=*.ts(x)` (sin globals.css ni tests) → vacío.
  `./init.sh` bloque 5 ("Cero literales hex fuera de globals.css") OK.
- `./init.sh --full` VERDE de punta a punta (reproducido por mí, resultados abajo).

---

## Tabla de completitud del filtrado (superficie → filtra → evidencia)

| Superficie pública / conteo | Filtra archived_at | Evidencia (archivo:línea) |
|---|---|---|
| Feed principal (home) | SÍ | `get-feed-posts.ts:28` `.is('archived_at', null)` |
| Featured (home) | SÍ | `get-featured-posts.ts:24` |
| Posts del autor (perfil) | SÍ | `get-author-posts.ts:22` |
| Topic + sus posts | SÍ | `get-topic-with-posts.ts:33` |
| Búsqueda de posts | SÍ | `search-posts.ts:20` |
| Sitemap (posts) | SÍ | `get-sitemap-posts.ts:16` |
| `src/app/sitemap.ts` | SÍ (transitivo) | usa `getSitemapPosts` + `getAuthorsDirectory`, ambas filtran (`sitemap.ts:15-19`) |
| Directorio de autores (count) | SÍ | `get-authors-directory.ts:39` (embed) + `:46` (claps embed) |
| Directorio de topics (count) | SÍ | `get-topics-directory.ts:33` (embed `posts.archived_at`) |
| Top topics (sugerencias /search) | SÍ | `get-top-topics.ts:17` (embed) |
| Búsqueda de autores (count) | SÍ | `search-authors.ts:24` (embed) |
| Author stats (stories + claps) | SÍ | `get-author-stats.ts:38` + `:46` (claps embed) |
| Library bookmarks (Your Library) | SÍ | `get-library-bookmarks.ts:21` (`post.archived_at`) |
| **Posts relacionados de /post/[slug]** | **SÍ (transitivo)** | `post/[slug]/page.tsx:126` `selectRelatedPosts(topicPosts, feedPosts)`; ambas fuentes filtran. `related-posts.ts` es util pura que solo combina las dos listas (no toca DB). |
| Writer dashboard (lista del dueño) | trae todos (correcto) | `get-writer-stories.ts:40` añade `archived_at` al select; el split lo hace `writer-stats.ts` (el dueño ve sus archivados en el tab Archived) |
| `get-post-by-slug` (Article Reader) | NO (a propósito) | `get-post-by-slug.ts:9-19`. La RLS oculta a anon (→ notFound); el dueño previsualiza. Patrón f41. Cubierto por la policy (verificada en DB + int-test `:157-181`). |
| `get-draft-for-edit` (reabrir en /write) | NO (correcto) | `get-draft-for-edit.ts:19-25`. Del DUEÑO (`eq('author_id', user.id)`, `status='draft'`); no es superficie pública. El dueño puede editar su draft archivado. |
| `get-post-engagement` | N/A | `get-post-engagement.ts`: consulta claps/bookmarks por `post_id` ya validado por la page; no lista posts. |
| `post-summary.ts` | N/A | solo el string SELECT compartido. |

**Conclusión**: NINGUNA superficie pública deja colar un archivado. Las 3 queries que NO
filtran son legítimas (slug-del-dueño con RLS, draft-del-dueño, engagement por id validado).
Los embeds usan la sintaxis correcta (`.is('posts.archived_at', null)` / `.is('post.archived_at', null)`).

---

## Análisis de la RLS

La policy `posts_select_published_or_own` (verificada leyéndola de `pg_policy` en la DB
reseteada) es la barrera dura, defensa en profundidad sobre los filtros de query:

- Rama dueño: `(select auth.uid()) = author_id` → el dueño ve TODO lo suyo (drafts,
  programados, archivados) → necesario para el dashboard y la previsualización por slug.
- Rama pública: `status='published' AND published_at<=now() AND archived_at IS NULL` →
  anon/otros usuarios NO leen un archivado por ningún medio (ni listados ni slug directo
  ni lectura cruda). Es el mismo trato que un post programado (f41).

Verificación dura (no me fié de la query): el int-test `:162-168` hace una lectura cruda
`anon.from('posts').select('slug').eq('slug', archivedSlug).maybeSingle()` → `data === null`.
Si la policy estuviera mal, esa lectura cruda devolvería el archivado aunque las queries de
listado lo filtraran. Es null → la policy oculta de verdad. Reversibilidad probada
(`:194-211` + `archive-post.int.test.ts:56-65`): desarchivar lo devuelve al feed.
`setPostArchived` jamás toca ajenos (`archive-post.int.test.ts:67-76`: intruso → false,
`archived_at` del dueño intacto).

---

## Fidelidad visual (feature con UI)

**APROBADA** (extensión coherente; sin MCP pencil en la sesión).

- **MCP pencil NO disponible** en mi sesión (limitación registrada en `progress/current.md`
  por el implementer). La parte UI de la f46 NO es un frame nuevo: es una extensión del
  dashboard (Vspox / mobile fXa3U) y del kebab `StoryRowMenu` ya verificados fieles a Pencil
  en la f18. Reutiliza `MENU_ITEM_CLASSES`, el `TabLink` existente y los mismos tokens.
- **Capturas del implementer revisadas** (leí los PNG):
  - `impl-f46-desktop-{light,dark}-archived-tab.png`: tab "Archived (N)" activo con underline
    accent terracota, "Published (0)" reflejando que el archivado no cuenta, fila archivada con
    su pill Published (conserva status original). Layout idéntico al dashboard f18 (header
    "Your stories", 3 stat cards, story list con textura de papel). Dark: tokens dark correctos.
  - `impl-f46-desktop-{light,dark}-kebab-archive.png`: menú "..." sobre published activo con
    "View story" + "Archive" (sin Unarchive), shadow-crayon.
  - `impl-f46-desktop-{light,dark}-kebab-unarchive.png`: menú sobre archivada con "Unarchive"
    (no Archive). El toggle Archive↔Unarchive responde al estado de la fila.
- **Desviaciones**: ninguna evidente. Crayon shadows cálidas, accent terracota, tabs/menú con
  el mismo dibujo del dashboard f18.

---

## DICTAMEN del fallo e2e `mobile-extended.spec.ts:76` (scroll horizontal /dashboard 390px)

**Veredicto: PREEXISTENTE / AJENO — NO BLOQUEA. La f46 no lo introdujo ni lo empeoró.**

Evidencia objetiva (no acepté la palabra del implementer; F46 SÍ tocó el dashboard):

1. **¿Lo modificó la f46?** `git status`/`git diff --stat` → `e2e/mobile-extended.spec.ts`
   y `src/app/(main)/dashboard/loading.tsx` **NO están en el changeset de la f46** (intactos).
2. **¿Contra qué mide el test?** El helper `expectNoHorizontalScroll`
   (`mobile-extended.spec.ts:14-19`) lee `documentElement.scrollWidth > clientWidth`
   **inmediatamente tras `page.goto(route)`**, sin esperar a `networkidle` ni a que el
   skeleton desaparezca. Con Server Components + Suspense + `next dev` compilando bajo
   demanda, el fallback `dashboard/loading.tsx` (`aria-busy='true'`, NO tocado por f46) está
   montado en ese instante. Ese loading tiene un skeleton `w-[360px]` SIN `max-w-full`
   (`loading.tsx:40`) que a 390px con padding `max-md:px-4` (área útil ~358px) **desborda**.
   El overflow es del estado de carga, no de la página resuelta.
3. **¿La página resuelta desborda?** NO. Medí con Playwright la dashboard mobile RESUELTA
   (login seed → /dashboard → esperar a que `aria-busy` desaparezca y exista el `<h1>` real
   + networkidle): `scrollWidth == clientWidth == 390`, `overflows: false`, **0 elementos
   desbordando** (offenders: []), 5 stories del seed renderizadas. Píxeles, no afirmaciones.
4. **¿El cambio mobile de f46 puede haberlo causado?** NO. El único cambio mobile es
   `mobileStories = stories.filter(archived_at === null)` (`page.tsx:81`). El seed tiene
   **0 posts archivados** (verificado: `select count(archived_at) from posts` → 0;
   `grep archived_at seed.sql` → 0). Con el seed, `mobileStories` === todas las stories
   activas → render mobile IDÉNTICO a antes de f46. El cambio es no-op con el seed.
5. **Reproducción aislada**: con el dev server YA caliente,
   `playwright test mobile-extended.spec.ts -g "rutas protegidas no producen scroll"
   --project=mobile-390 --retries=0 --repeat-each=5` → **5/5 passed**. El fallo solo
   aparece bajo la latencia de primera compilación del dev (carrera contra el skeleton),
   misma familia de deuda que el flaky `a11y-seo.spec.ts:21` (que el brief declara ajena).
6. **En mi `./init.sh --full` el e2e completo pasó VERDE** (incluido mobile-extended).

El flaky `a11y-seo.spec.ts:21` (deuda f28) está siendo arreglado por otro esfuerzo presente
en el worktree (ver observación abajo); el brief lo declara ajeno y no bloqueante.

---

## Verificación ejecutable (reproducida por mí)

### Entorno
- `pnpm exec supabase status` → running (solo imgproxy/pooler parados, irrelevantes).
- `pnpm db:reset` → aplica las 6 migraciones (incl. `...150000_dashboard_archive.sql`) + seed, sin error.

### `pnpm test:int`
```
Test Files  35 passed (35)
      Tests  165 passed (165)
```
Los 2 nuevos aislados (`dashboard-archive.int` + `archive-post.int`): **15 passed (2 files)**.

### `./init.sh --full` — VERDE de punta a punta
```
[OK] node v24.13.1 / pnpm 11.1.1 / node_modules
[OK] pnpm-lock.yaml presente; sin lockfiles npm/yarn
[OK] archivos base del arnés
[OK] feature_list.json válido (49 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes — Test Files 128 passed (128), Tests 755 passed (755)
[OK] Supabase local arriba
[OK] Tests de integración verdes
[OK] Build de producción OK
[OK] E2E verdes
[OK] Entorno listo.
```
- unit: **755 passed / 128 files** (coincide con el impl).
- int: verde (165). e2e: VERDE completo en mi corrida (incluido el mobile-extended que el
  impl reportó como fallo — caracterizado arriba como flaky de timing del dev, no regresión).

---

## Conformidad con docs (architecture / conventions)

- **Capas**: migración SQL en `supabase/migrations/`; acceso a datos en `lib/queries`
  (lectura) y `lib/actions` + `lib/actions/posts-core.ts` (mutación con núcleo testeable);
  UI en `components/ui` (`StoryRowMenu` cliente con interactividad real, `DashboardTabs`
  presentacional); `page.tsx` compone. Respeta las 4 capas.
- **Cero hex fuera de globals.css**: verificado (grep vacío + init bloque 5).
- **Sin `@supabase/supabase-js` directo en componentes**: solo `lib/supabase/server.ts`
  (tipo, patrón ssr) y un comentario en `cover-upload.ts`. Ningún componente lo importa.
- **neostandard**: `pnpm lint` limpio (init bloque 6). TS estricto, typecheck limpio.
  Server Components por defecto; `'use client'` solo en `story-row-menu.tsx` (interactividad).
- **Tests colocados**: `setPostArchived` cubierto por `archive-post.int.test.ts`; cada
  componente/util modificado con su test al lado y actualizado.
- **C2 (estado coherente)**: 1 sola feature `in_progress` (la 46). f47 ya `done` con su commit.

---

## Observación NO bloqueante (trazabilidad para el leader)

El worktree contiene cambios de DOS esfuerzos mezclados:
- **f46 dashboard_archive** (esta review).
- **Fix de deuda f28** (flaky a11y): `src/components/providers/transition-router-provider.tsx`
  (+su `.test.tsx`) y `e2e/a11y-seo.spec.ts` están modificados, con
  `progress/impl_flaky_a11y_focus.md` y `progress/review_flaky_a11y_focus.md` (APPROVED) sin
  trackear. Ese fix ya fue revisado y aprobado por separado; el brief declara el flaky
  `a11y-seo.spec.ts:21` ajeno y no bloqueante. NO es trabajo de la f46, pero comparte rama.
  Lo señalo para que el leader lo tenga en cuenta al componer el/los commit(s): conviene
  separar el commit de f46 del commit del fix a11y. No afecta la correctitud de la f46 ni
  ningún gate (init.sh --full verde con todo incluido).

También hay progress de otras features sin trackear (`explore_follow_feed_tabs.md`) — planning,
no código; irrelevante para esta feature.

---

## Cambios requeridos

Ninguno. La feature está completa y correcta:
- Migración aditiva + tipos regenerados (verificado en DB y git).
- Policy RLS reescrita y verificada en la DB real + int-test de lectura cruda (la barrera dura
  funciona: anon no lee archivados ni por slug).
- Filtrado completo en TODAS las superficies públicas + sitemap + posts relacionados de
  /post/[slug] (transitivo) + library + stats/directorios.
- Dashboard funcional (tab Archived real, kebab Archive/Unarchive sin confirm, stats sin
  archivados), RTL actualizados (el tab inerte ya no se congela) + cobertura nueva.
- Cero hex fuera de globals.css; `./init.sh --full` VERDE reproducido.
- Fidelidad visual coherente con f18 (extensión, no frame nuevo).
- El fallo e2e mobile es preexistente/ajeno (timing del dev contra el loading skeleton no
  tocado por f46; página resuelta no desborda — medido a 390px con 0 offenders).

**APROBADO.**
