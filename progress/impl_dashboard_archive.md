# Impl — Feature 46 `dashboard_archive`

Pestaña **Archived** del Writer Dashboard funcional: archivar/desarchivar stories
(reversible), modelo `archived_at` ortogonal a `status`, barrera RLS y exclusión de
archivados en todos los listados públicos. Mismo molde que f40 (visibility) /
f41 (scheduled).

## 1. Migración (aditiva, archivo nuevo)

`supabase/migrations/20260616150000_dashboard_archive.sql`
- `alter table public.posts add column archived_at timestamptz;` (nullable, sin
  default-truthy → todos los posts existentes quedan activos sin backfill).
  `comment on column` documenta la semántica.
- **Policy reescrita** `posts_select_published_or_own` (drop + create, patrón f41):
  ```sql
  using ((select auth.uid()) = author_id
         or (status = 'published' and published_at <= now() and archived_at is null))
  ```
  La rama pública suma `and archived_at is null`: anon/otros NO leen un archivado
  ni por slug directo; el dueño (`auth.uid() = author_id`) sigue viendo TODO lo
  suyo (drafts, programados y archivados → dashboard).
- `pnpm db:reset` aplica las 6 migraciones limpio; `pnpm exec supabase gen types
  typescript --local` regenera `src/lib/supabase/database.types.ts` (`archived_at:
  string | null` en Row/Insert/Update) — committeado y pasado por `pnpm lint --fix`
  (la CLI genera con comillas dobles; el repo usa neostandard).

## 2. Server actions (núcleo testeable)

- `src/lib/actions/posts-core.ts:74` → `setPostArchived(supabase, postId, archived)`:
  `update({ archived_at: archived ? now : null }).eq('id').select('id').maybeSingle()`;
  devuelve `data !== null`. La RLS `posts_update_own` impide tocar ajenos
  (`maybeSingle()` null = error honesto). Mismo molde que `deleteDraftRow`, pero
  reversible y SIN tocar `status`.
- `src/lib/actions/posts.ts:273` → `archivePost(postId)` / `unarchivePost(postId)`
  (delegan en un `setArchived` privado): auth (`getUser` → `redirect('/signin')`),
  `revalidatePath('/dashboard')` + `revalidatePath('/', 'layout')` (archivar cambia
  qué hay en los listados públicos). Resultado tipado `ArchivePostResult`.

## 3. Kebab `StoryRowMenu`

`src/components/ui/story-row-menu.tsx`
- `StoryRowMenuStory` gana `archived_at: string | null`.
- Nuevo `<button role='menuitem'>` con `useTransition`: **Archive** si la story está
  activa (`archived_at === null`), **Unarchive** si está archivada. Archivar es
  reversible → SIN alertdialog de confirmación (a diferencia de Delete draft). Error
  inline (`role='alert'`) si la action falla; el menú no se cierra en error.
- Se añade tras los items por status (View story / Edit draft+Delete draft), que se
  conservan. `WriterStory` ya satisface `StoryRowMenuStory`, así que `story-row.tsx`
  no cambia (pasa la fila completa).

## 4. Tabs + queries del dashboard

- `src/lib/writer-stats.ts`:
  - `DashboardTab` = `'published' | 'drafts' | 'archived'`; `parseDashboardTab`
    reconoce `'archived'` (antes lo mapeaba a `'published'`).
  - `computeWriterStats`: deriva sobre los **activos** (`archived_at === null`) →
    Published/Drafts y claps/bookmarks recibidos EXCLUYEN archivados; nuevo campo
    `archived` = nº de archivados.
  - `storiesForTab`: tab `archived` → todos los archivados (published o draft),
    orden `archived_at` desc; Published/Drafts filtran `isActive && status`.
- `src/components/ui/dashboard-tabs.tsx`: Archived pasa a `TabLink` real
  (`/dashboard?tab=archived`, con `archivedCount`); deja de ser el `<span>` muerto.
- `src/lib/queries/get-writer-stories.ts`: el `select` añade `archived_at`;
  `WriterStory` gana `archived_at`.
- `src/app/(main)/dashboard/page.tsx`: pasa `archivedCount`, mapas
  `TAB_EMPTY_LABEL`/`TAB_SECTION_LABEL` por tab; la lista **mobile** (sin tabs ni
  kebab, frame fXa3U) filtra `archived_at === null` (`mobileStories`) — los
  archivados se gestionan solo en desktop.

## 5. Exclusión de archivados en TODOS los listados públicos + sitemap + stats

`.is('archived_at', null)` (o `.is('posts.archived_at', null)` / `.is('post.archived_at',
null)` en embeds), sumado al filtro `visibility='public'` (f40) y `published_at<=now`
(f41):
- `get-feed-posts.ts:28`, `get-featured-posts.ts:24`, `get-author-posts.ts:22`,
  `get-topic-with-posts.ts:33`, `search-posts.ts:20`, `get-sitemap-posts.ts:16`.
- Directorios/conteos: `get-authors-directory.ts:39,46`, `get-topics-directory.ts:33`,
  `get-top-topics.ts:17`, `search-authors.ts:24`.
- Stats: `get-author-stats.ts:38,46` (decisión de stats abajo).
- `get-library-bookmarks.ts:21`: un bookmark sobre un archivado tampoco aparece en
  Your Library (sale de circulación pública, igual que un despublicado).
- `src/app/sitemap.ts`: usa `getSitemapPosts` y `getAuthorsDirectory` (ya filtran),
  así que el sitemap excluye archivados sin tocar el archivo.
- `get-post-by-slug.ts` **NO** se filtra a propósito: la RLS oculta el archivado a
  anon (→ `notFound()`), pero deja que el DUEÑO lo previsualice por slug (igual que
  f41 con programados; "el dueño sigue viéndolo todo").

## Decisión de stats

Los archivados NO cuentan como "stories published" ni inflan claps/bookmarks
recibidos del dashboard ni las stats públicas (`get-author-stats`, directorios): se
excluyen igual que de los listados. Las stat cards reflejan lo que el público ve.
`computeWriterStats` deriva sobre los activos; los conteos de claps/bookmarks se
calculan solo sobre posts activos en la DB.

## Tests añadidos

- **Integración** (`pnpm test:int`):
  - `src/lib/queries/dashboard-archive.int.test.ts` (gemelo de `post-visibility.int`):
    un post archivado no aparece en feed/featured/author/topic/search/sitemap ni en
    conteos de directorios; anon NO lo lee por slug (RLS), el dueño SÍ (slug + lectura
    cruda del dashboard); el activo aparece normal; **desarchivar lo devuelve** al feed.
  - `src/lib/actions/archive-post.int.test.ts` (gemelo de `posts-core.int`):
    `setPostArchived` archiva/desarchiva propios (reversible) y JAMÁS toca ajenos (RLS).
  - Actualizado `get-writer-stories.int.test.ts`: el `toEqual` de stats suma `archived: 0`.
- **RTL** (`pnpm test:unit`):
  - `writer-stats.test.ts`: `parseDashboardTab('archived')`, exclusión de archivados de
    published/drafts/stats, tab `archived` poblado y orden.
  - `dashboard-tabs.test.tsx`: Archived es link real (`?tab=archived`) con count y estado
    activo (sustituye el test que lo congelaba como inerte).
  - `story-row-menu.test.tsx`: Archive en activos, Unarchive en archivados, llaman a la
    action correcta, sin confirm, error inline.
  - `page.test.tsx` (dashboard): Archived es tab real; `?tab=archived` lista solo
    archivados y Published/Drafts los excluyen; stats no los cuentan (sustituye el test
    "Archived presentacional").
  - Fixtures `makeStory` (`story-row`, `story-meta`, `writer-stats`, dashboard `page`)
    ganan `archived_at: null`.
- **E2E** (`e2e/dashboard.spec.ts:105`): publicar → Archive desde el kebab → la story
  sale de Published y del feed, entra en Archived (counts) → Unarchive la devuelve a
  Published y al feed. Desktop-1440 verde; mobile correctamente skipped (kebab/tabs
  solo-desktop).

## Verificación — `./init.sh --full`

- env / package manager / archivos base: OK
- tokens (cero hex fuera de globals.css): OK
- lint (neostandard): OK
- typecheck: OK
- **unit: 755 passed (128 files)** (baseline 745 → +10)
- supabase local: OK
- **test:int: verde** (incluye los 2 nuevos int files, 15 tests, + visibility/scheduled
  intactos)
- build de producción: OK
- **e2e: 1 fallo PRE-EXISTENTE y ajeno** → `mobile-extended.spec.ts:76` ("con sesión:
  rutas protegidas no producen scroll horizontal a 390px") en `/dashboard`. El resto
  verde (112 passed / 31 skipped en la corrida full; mi nuevo flujo de archive y los
  de visibility/scheduled verdes).

### Sobre el fallo e2e (no es regresión de f46)

- Reproducido aislado con `--repeat-each=5` → falla 3/5: NO es solo flaky por carga.
- **Causa**: el snapshot de la página fallida muestra `status: Loading your stories…`
  — el test mide `document.scrollWidth` justo tras `goto`, mientras el **loading
  skeleton** (`dashboard/loading.tsx`) sigue montado bajo la latencia de compilación
  del `next dev`. El overflow es del estado de carga, no de la página resuelta.
- **Prueba directa**: con la dashboard YA resuelta a 390px (esperando a que
  desaparezca el skeleton + networkidle), `scrollWidth == clientWidth == 390`, **cero
  elementos desbordando**. El seed NO tiene posts archivados → la lista mobile renderiza
  idéntica a antes de f46 (mi cambio mobile solo filtra `archived_at === null`, no-op
  con el seed).
- `mobile-extended.spec.ts` y `dashboard/loading.tsx` NO están en mi changeset (git
  status). Es la misma familia de deuda que el flaky `a11y-seo.spec.ts:21` señalado en
  el brief (medición que corre contra el estado de carga del dev). No lo toco.

## Restricciones

- Cero hex fuera de `globals.css` (init.sh OK). Solo pnpm. Ningún componente importa
  `@supabase/supabase-js` directo (las actions/queries usan los clientes `@supabase/ssr`
  vía `createClient`/`TypedSupabaseClient`; `int-test-helpers` es el único que lo usa y
  es solo de tests). Migración aditiva (no edita previas). f40/f41 intactas (el filtro
  de archivado se SUMA; e2e de ambas verde).

## Fidelidad visual

- Las MCP `pencil` NO estaban disponibles en la sesión (todas devuelven "No such tool
  available"); registrado en `progress/current.md`. La parte UI es una EXTENSIÓN de
  componentes ya verificados fieles a Pencil en la f18 (dashboard Vspox/fXa3U, kebab
  `StoryRowMenu`, tabs `DashboardTabs`): se reutilizan `MENU_ITEM_CLASSES`, el `TabLink`
  existente y los mismos tokens — no es frame nuevo.
- Screenshots reales del preview (1440×900) en `progress/design-refs/`:
  `impl-f46-desktop-{light,dark}-kebab-archive.png` (menú con Archive sobre published),
  `impl-f46-desktop-{light,dark}-archived-tab.png` (tab Archived activo + fila + stat
  "0 stories published" porque el archivado no cuenta),
  `impl-f46-desktop-{light,dark}-kebab-unarchive.png` (menú con Unarchive en archivada).
  Verificados: crayon shadows cálidas, accent terracota, tokens dark correctos, mismo
  dibujo de tabs/menú del dashboard f18.
