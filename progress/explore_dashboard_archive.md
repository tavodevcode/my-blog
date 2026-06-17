# Explore — Writer Dashboard + modelo de estado de posts → cómo implementar "Archived"

> EXPLORER read-only. Mapea el estado actual para decidir el alcance de la pestaña **Archived**
> (hoy: el tab existe pero es 100% presentacional, no filtra ni navega).

---

## TL;DR del alcance

- **NO existe ningún modelo de "archived"** en la DB ni en el código. El enum `post_status` es
  solo `('draft','published')`. No hay columna `archived` ni `archived_at`. El tab "Archived"
  es un `<span>` muerto, deliberadamente inerte (con tests que lo congelan así).
- La feature **requiere una migración aditiva** (archivo nuevo numerado) + regenerar
  `database.types.ts`. El patrón f40/f41 da el molde exacto.
- **Ya hay kebab menu por fila** (`StoryRowMenu`, client island) donde colgar "Archive"/"Unarchive",
  y un patrón de Server Action (`deleteDraft`) + núcleo testeable (`deleteDraftRow`) calcado.
- El **patrón de filtrado de listados** a reutilizar es el de f40/f41: cada query pública añade
  `.eq(...)` / `.lte(...)` y, para la barrera dura, se reescribe la policy de SELECT.

---

## 1. Página del dashboard y sus componentes — ¿cómo se renderizan los tabs?

**Ruta:** `src/app/(main)/dashboard/page.tsx` (Server Component, ruta protegida; `getSessionProfile`
null → `redirect('/signin')`). También `loading.tsx` y los tests `page.test.tsx`, `loading.test.tsx`.

Flujo de datos (`page.tsx:52-63`):
1. `getWriterStories(supabase)` → lista única de TODOS los posts del autor.
2. `computeWriterStats(stories)` → stats de las 3 cards.
3. `parseDashboardTab(tab)` lee `?tab=` y `storiesForTab(stories, activeTab)` filtra las filas.

Los tabs viven en **`src/components/ui/dashboard-tabs.tsx`**:
- **Published / Drafts SON funcionales**: `<TransitionLink>` server-rendered por `?tab=` con counts
  reales (`dashboard-tabs.tsx:50-59`). `href='/dashboard'` y `href='/dashboard?tab=drafts'`.
- **Archived es un `<div><span>` muerto** (`dashboard-tabs.tsx:60-63`): texto "Archived" en
  `text-text-muted`, **sin** `href`, **sin** `onClick`, **sin** role. No es ni link ni botón.
  El comentario `dashboard-tabs.tsx:8-9` lo justifica: *"post_status no tiene ese estado en el
  esquema (decisión 3 del explore), sin tab fantasma clicable."*

El tab "Archived" **ni siquiera filtra**: `parseDashboardTab` (`writer-stats.ts:38-41`) solo
reconoce `'drafts'`; cualquier otro valor (incl. `'archived'`) cae a `'published'`. Confirmado por
test `writer-stats.test.ts:69`: `parseDashboardTab('archived')` → `'published'`.

Tests que **congelan** el comportamiento inerte (habrá que reescribirlos al implementar):
- `dashboard-tabs.test.tsx:34-38`: "Archived es presentacional muted: ni link ni botón".
- `page.test.tsx:175-178`: "Archived queda presentacional: ni link ni botón".

Los tabs son **solo desktop** (`page.tsx:107` envoltorio `max-md:hidden`). En mobile la
`StoryListCard` lista TODAS las stories mezcladas sin tabs (`page.tsx:124-126`).

---

## 2. Query que alimenta el dashboard

**`src/lib/queries/get-writer-stories.ts`** — `getWriterStories(supabase)`:
- Dos requests en paralelo, sin N+1 (`get-writer-stories.ts:35-42`):
  1. `posts` del `author_id` con `claps (count)` embebidos, `order('updated_at', desc)`.
  2. RPC `get_my_bookmark_counts` (security definer, migración `20260612090000`) para contar
     bookmarks recibidos sin violar la RLS "solo lo propio" de bookmarks.
- El `select` actual (`get-writer-stories.ts:38`):
  `'id, title, slug, status, published_at, updated_at, content, claps (count)'`.
- **Distinción published/drafts:** NO en la query — trae todos los posts del autor (RLS
  `posts_select_published_or_own` deja ver lo propio). El split se hace en memoria con
  `computeWriterStats` y `storiesForTab` (`src/lib/writer-stats.ts`), filtrando por
  `story.status === 'published' | 'draft'`.
- **Noción de "archived": NINGUNA.** El tipo `WriterStory` (`get-writer-stories.ts:15-27`) tiene
  `status: 'draft' | 'published'`, sin campo de archivado.

Para "Archived" habría que: (a) añadir el campo nuevo al `select`, (b) propagarlo a `WriterStory`,
(c) ampliar `DashboardTab` a `'published'|'drafts'|'archived'`, `parseDashboardTab` y `storiesForTab`.

---

## 3. Modelo de datos — `status`, ¿existe `archived`?

**Enum (migración inicial `supabase/migrations/20260611080000_initial_schema.sql:14`):**
```sql
create type public.post_status as enum ('draft', 'published');
```
Tabla `posts` (`initial_schema.sql:40-54`): `status post_status not null default 'draft'`,
`published_at timestamptz`, constraint `posts_published_requires_date`
(`status <> 'published' or published_at is not null`). **No hay** columna `archived` ni `archived_at`.

f40 añadió `visibility public.post_visibility not null default 'public'`
(`20260616120000_post_visibility.sql`). f41 no añadió columnas, solo reescribió la policy de SELECT
(`20260616130000_scheduled_publish.sql`). f42 añadió el bucket de Storage, no tocó `posts`.

**`src/lib/supabase/database.types.ts`** (generado) confirma el modelo:
- `Enums` (línea 259-261): `post_status: 'draft' | 'published'`, `post_visibility: 'public' | 'unlisted'`.
- `posts.Row` (≈143-152): `status: Enums['post_status']`, `visibility: Enums['post_visibility']`,
  `cover_image: string | null`, etc. Sin nada de archivado.

### Patrón de migraciones del repo (cómo replicar)
- **Aditivas y numeradas**: `YYYYMMDDHHMMSS_nombre.sql`. Archivo NUEVO por feature, NUNCA se editan
  migraciones previas (lo dicen explícitamente las cabeceras de f40/f41/f42).
- Default seguro para no requerir backfill (f40: `default 'public' not null`).
- `comment on column ...` documentando la semántica.
- **Regenerar tipos**: `docs/architecture.md:38-39` →
  `pnpm exec supabase gen types typescript --local` sobrescribe `database.types.ts`.
  (No hay script `db:types` en package.json; sí `db:reset` = `supabase db reset`).
- Reset local: `pnpm db:reset`.

### Decisión recomendada de modelado (dos opciones)
- **Opción A — columna `archived_at timestamptz null` (RECOMENDADA).** Aditiva pura, default NULL =
  "no archivado", sin backfill. Permite "archivar" un post **published o draft** sin perder su
  `status` original (al desarchivar, vuelve a su lista natural). Es ortogonal a `status` y a
  `visibility`, igual que `visibility` es ortogonal a `status`. Encaja con el patrón f40 (columna
  nueva nullable/default) y se filtra como f41 (`archived_at is null` en listados).
- **Opción B — añadir valor `'archived'` al enum `post_status`.** `ALTER TYPE ... ADD VALUE` es
  aditivo pero **colapsa** la información: un post archivado pierde si era draft o published, y hay
  que revisar el constraint `posts_published_requires_date` y todo `eq('status','published')`.
  Más invasivo. Preferir A salvo que producto quiera que "archived" sea un estado excluyente.

> Nota: con Opción A, "archived" probablemente deba **dominar** sobre status en la UI del dashboard
> (un post archivado sale de Published/Drafts y aparece solo en Archived), decisión a fijar en la
> impl. `storiesForTab` filtraría `archived_at != null` para el tab Archived y `archived_at == null`
> (+ el status correspondiente) para Published/Drafts.

---

## 4. Server actions de posts — ¿qué hay y qué añadir?

**`src/lib/actions/posts.ts`** (`'use server'`) — patrón: errores tipados (nunca pantalla rota),
auth con `supabase.auth.getUser()` → `redirect('/signin')`, RLS hace cumplir el dueño,
`revalidatePath` tras mutar. Acciones existentes:
- `saveDraft` (`posts.ts:110`) — crea/actualiza draft (status='draft').
- `publishPost` (`posts.ts:176`) — publica (status='published', resuelve `published_at` vía
  `resolvePublishAt`), `revalidatePath('/', 'layout')` + `redirect`.
- `deleteDraft(postId)` (`posts.ts:256-271`) — **el molde exacto para archive/unarchive**:
  ```ts
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect('/signin')
  try {
    const deleted = await deleteDraftRow(supabase, postId)   // núcleo testeable
    if (!deleted) return { ok: false, error: 'Only your own drafts can be deleted.' }
    revalidatePath('/dashboard')
    return { ok: true }
  } catch { return { ok: false, error: '...' } }
  ```

**`src/lib/actions/posts-core.ts`** — núcleo sin `'use server'`, testeable directo en int-tests:
- `resolvePublishAt(raw, now?)` (puro, f41).
- `deleteDraftRow(supabase, postId)` (`posts-core.ts:57-71`) — `delete().eq('id').eq('status','draft')
  .select('id').maybeSingle()`; devuelve `data !== null`. Doble cinturón: filtro de columna + RLS.

**Qué añadir:** `archivePost(postId)` / `unarchivePost(postId)` en `posts.ts`, delegando en un núcleo
`setPostArchived(supabase, postId, archived: boolean)` en `posts-core.ts` que haga
`update({ archived_at: archived ? new Date().toISOString() : null }).eq('id', postId).select('id')
.maybeSingle()` y devuelva `data !== null` (la RLS `posts_update_own` ya impide tocar ajenos →
`maybeSingle` null = error honesto, mismo patrón que `deleteDraftRow`). `revalidatePath('/dashboard')`
y, como archivar saca de listados públicos, conviene también `revalidatePath('/', 'layout')`.

---

## 5. RLS y listados públicos — ¿desaparece un post archivado?

Sí: un archivado debería comportarse como un unlisted/programado — **fuera de** home/feed/autor/topic/
búsqueda **y de `/post/[slug]`** (un post archivado no es público).

**Patrón f40/f41 a reutilizar (defensa en profundidad):**

(a) **Listados** — cada query pública añade su filtro. Hoy TODAS comparten exactamente:
`.eq('status','published').eq('visibility','public').lte('published_at', new Date().toISOString())`.
Confirmado en:
- `get-feed-posts.ts:24-27`, `get-author-posts.ts:18-21`, `get-topic-with-posts.ts:28-32`,
  `search-posts.ts:17-21`, `get-featured-posts.ts:19-22`.
- `get-post-by-slug.ts:13-16` (detalle): `.eq('slug', slug).eq('status','published')`.
- También revisar `get-sitemap-posts.ts` y `get-author-stats` / directorios (los counts no deben
  inflar con archivados).

Con Opción A, añadir a cada una `.is('archived_at', null)` (o `.eq` según convención). Es un cambio
mecánico replicando lo que hicieron f40 (`visibility`) y f41 (`published_at`).

(b) **Barrera dura en RLS** — f41 reescribió la policy de SELECT
(`20260616130000_scheduled_publish.sql:18-25`):
```sql
drop policy "posts_select_published_or_own" on public.posts;
create policy "posts_select_published_or_own" on public.posts
  for select to anon, authenticated
  using ((select auth.uid()) = author_id
         or (status = 'published' and published_at <= now()));
```
Para archived, la policy debe negar a anon/otros leer un post archivado **incluso por slug directo**.
La nueva migración haría `drop policy ... ; create policy ...` añadiendo
`and archived_at is null` a la rama pública:
```sql
using ((select auth.uid()) = author_id
       or (status = 'published' and published_at <= now() and archived_at is null))
```
Así el dueño sigue viendo TODO lo suyo (incl. archivados, para el dashboard) y `/post/[slug]` de un
post archivado da `notFound()` para terceros (igual que f41 con programados).

> El patrón explícito de doble capa está documentado en las cabeceras de las migraciones f40/f41 y
> verificado en `src/lib/queries/post-visibility.int.test.ts` (el unlisted es legible por slug pero
> no aparece en listados ni infla counts) y `scheduled-publish.int.test.ts`. La impl de archive debe
> añadir un int-test gemelo: archivado NO aparece en listados, NO legible por slug para anon, SÍ
> visible para el dueño en su dashboard.

---

## 6. Kebab menu "..." por story — ¿dónde cuelga "Archive"/"Unarchive"?

Sí existe. **`src/components/ui/story-row.tsx`** renderiza cada fila (Server Component) con el badge
de estado (`TagPill` Published/Draft, `story-row.tsx:27-29`) y monta el menú:
`<StoryRowMenu story={story} />` (`story-row.tsx:30-32`), **solo desktop** (`max-md:hidden`).

**`src/components/ui/story-row-menu.tsx`** (`'use client'`) es el sitio exacto donde añadir las
acciones. Hoy ofrece (`story-row-menu.tsx:98-118`):
- Published → "View story" (link a `/post/[slug]`).
- Draft → "Edit draft" (`/write?draft=`) + "Delete draft" (con confirm accesible inline
  `role=alertdialog` + Cancel/Delete; **PROHIBIDO `window.confirm`** por conventions).
- Patrón de apertura/cierre (Escape + pointerdown fuera) y `useTransition` para la action.

**Dónde añadir Archive/Unarchive:**
- Nuevo `<button role='menuitem'>` que llame a `archivePost`/`unarchivePost` vía `startTransition`,
  igual que el handler `handleDelete` (`story-row-menu.tsx:61-74`).
- Si el post NO está archivado → "Archive" (disponible tanto en Published como en Draft);
  si está archivado → el menú debe ofrecer "Unarchive" (y el tab Archived es donde se ve).
- El tipo local `StoryRowMenuStory` (`story-row-menu.tsx:15-20`) tendría que incluir el nuevo
  flag/campo (`archived_at` o un booleano derivado) para decidir qué item mostrar.
- Confirmación: borrar es destructivo e irreversible (alertdialog); archivar es reversible, así que
  probablemente NO necesita confirm — decisión de UX a fijar.

**Diseño Pencil:** el frame del dashboard es `Vspox` (y mobile `fXa3U`); el menú es "Row More". El
diseño se lee SOLO vía MCP `pencil` (NUNCA Read sobre el `.pen`) — al implementar, verificar si el
frame dibuja un item "Archive"/"Unarchive" o si es una extensión coherente del menú existente.

---

## Archivos clave (rutas absolutas)

- Página: `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/app/(main)/dashboard/page.tsx`
- Tabs: `.../src/components/ui/dashboard-tabs.tsx` (+ `dashboard-tabs.test.tsx`)
- Stats/tabs lógica: `.../src/lib/writer-stats.ts` (+ `writer-stats.test.ts`)
- Query: `.../src/lib/queries/get-writer-stories.ts`
- Fila + menú: `.../src/components/ui/story-row.tsx`, `.../src/components/ui/story-row-menu.tsx`
- Actions: `.../src/lib/actions/posts.ts`, `.../src/lib/actions/posts-core.ts`
- Listados a filtrar: `.../src/lib/queries/get-feed-posts.ts`, `get-author-posts.ts`,
  `get-topic-with-posts.ts`, `search-posts.ts`, `get-featured-posts.ts`, `get-post-by-slug.ts`,
  `get-sitemap-posts.ts`
- Migraciones (patrón): `.../supabase/migrations/20260616120000_post_visibility.sql`,
  `20260616130000_scheduled_publish.sql`, `20260611080000_initial_schema.sql`
- Tipos: `.../src/lib/supabase/database.types.ts`
- Int-tests modelo: `.../src/lib/queries/post-visibility.int.test.ts`, `scheduled-publish.int.test.ts`
