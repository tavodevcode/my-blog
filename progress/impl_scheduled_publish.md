# Impl — Feature 41 `scheduled_publish`

Programar la fecha de publicación: un post `published` con `published_at`
**futura** es un post *programado* — no visible para anon (ni por slug, lo
bloquea la RLS) ni en listados hasta su fecha; el **dueño sí lo ve** (dashboard
y por slug autenticado). "Publish now" (sin fecha) publica al instante.

## Archivos modificados / creados

### Editor (capa 1, UI)
- `src/components/ui/write-editor.tsx`
  - Estado controlado nuevo `publishAt` (`useState('')`), mismo motivo que
    título/cuerpo/visibility: tras una form action React 19 resetea los campos
    no controlados y se perdería la elección.
  - Sustituido el `<div>` estático "Publish now" (con icono `Calendar`) por un
    `<input type='datetime-local' name='publishAt' aria-label='Publish date'>`
    real, estilizado con tokens (`rounded-md border border-border-subtle
    bg-surface-input px-3.5 py-2.5 font-body text-sm text-text-primary`). Mismo
    contenedor del frame (radius + border-subtle); el icono de calendario lo
    aporta el propio control nativo `datetime-local`. Eliminado el import
    `Calendar` (ya no se usa) → cero hex, cero literal mágico.
  - Helper textual bajo el input: `Publishes now` (vacío) / `Scheduled for
    later` (con valor), para que el estado sea evidente.
- `src/components/ui/write-editor.test.tsx`
  - Reescrito el test del sidebar: ahora verifica el input `datetime-local`
    (`type`, `name`, value inicial vacío, helper "Publishes now").
  - Test nuevo: al teclear una fecha futura el helper pasa a "Scheduled for
    later".
  - Test nuevo: Publish envía `publishAt` al server action mock.

### Server Action (capa 3c)
- `src/lib/actions/posts-core.ts`
  - Helper PURO nuevo `resolvePublishAt(raw, now = Date.now())` (mismo patrón
    que `deleteDraftRow`: lógica testeable fuera del módulo `'use server'`).
    Reglas: vacío → `now()`; no parseable → error claro
    (`INVALID_PUBLISH_DATE_MESSAGE`); pasada (con margen
    `PUBLISH_AT_PAST_TOLERANCE_MS = 60s`) → `now()`; futura → esa fecha (ISO).
- `src/lib/actions/posts-core.test.ts` (nuevo)
  - 8 unit tests deterministas (now inyectado): vacío, solo-espacios, futura,
    pasada clara, dentro/fuera del margen de tolerancia, no parseable, y el
    fallback a `Date.now()` real.
- `src/lib/actions/posts.ts`
  - `publishPost` importa y llama `resolvePublishAt(String(formData.get(
    'publishAt') ?? ''))` ANTES de tocar la DB; si `!ok` devuelve el error
    tipado al formulario (no escribe nada). `published_at` pasa de
    `new Date().toISOString()` fijo a `publishAt.publishedAt`. `status`
    sigue siendo `'published'` siempre → respeta el constraint
    `posts_published_requires_date` (siempre hay fecha). `saveDraft` NO cambia.

### Migración RLS aditiva (capa de datos)
- `supabase/migrations/20260616130000_scheduled_publish.sql` (nuevo, timestamp
  posterior a la f40 `…120000`)
  - `drop policy "posts_select_published_or_own"` + `create policy …` con
    `using ((select auth.uid()) = author_id OR (status = 'published' AND
    published_at <= now()))`. El dueño sigue viendo todo lo suyo (drafts +
    programados); anon/otros solo ven published con fecha ya llegada — ni por
    slug pueden leer un programado. No toca migraciones previas.
  - `post_topics_select_visible` se deja intacta (fuera de scope): un anon que
    pudiera leer un `post_topics` apunta a un post que la RLS de `posts` ya le
    oculta, así que es inocuo. Misma decisión que tomó la f40.

### Listados — defensa en profundidad (capa 3b, queries)
Añadido `.lte('published_at', new Date().toISOString())` (o
`.lte('posts.published_at', nowIso)` sobre el embed) a TODAS las queries de
listado de posts publicados, junto al `visibility='public'` de la f40:
- `get-feed-posts.ts`, `get-featured-posts.ts`, `get-author-posts.ts`,
  `get-topic-with-posts.ts`, `search-posts.ts`, `get-sitemap-posts.ts`.
- Conteos/stats: `get-authors-directory.ts` (posts embed + claps embed),
  `get-topics-directory.ts`, `get-top-topics.ts`, `get-author-stats.ts`
  (posts count + claps embed), `search-authors.ts`. En los embeds de claps se
  añadió `published_at` al select del recurso anidado para poder filtrarlo.

**NO se filtran por fecha** (correcto):
- `get-post-by-slug.ts` — deja decidir a la RLS: anon → null → la página hace
  `notFound()` (404); el dueño autenticado → ve su programado.
- `get-writer-stories.ts` — el dashboard del dueño DEBE mostrar sus
  programados (no se filtra por fecha ni por status).
- `get-library-bookmarks.ts` — bookmarks privados del propio usuario.

### Tests
- `src/lib/queries/scheduled-publish.int.test.ts` (nuevo, 11 it): patrón de
  `post-visibility.int.test.ts`. Un post `published`/`public` con
  `published_at` futura (now + 30 días) NO aparece en feed/featured/author/
  topic/search/sitemap ni en los conteos de autor (1 story, no 2); la RLS lo
  oculta a anon por slug (getPostBySlug → null y lectura cruda → null) PERO el
  dueño SÍ lo ve por slug autenticado y en una lectura cruda de sus posts
  (dashboard). El post con `published_at` pasada (control) aparece en todo.
- `e2e/scheduled-publish.spec.ts` (nuevo, 2 tests desktop, skip mobile como
  write/post-visibility): publicar con fecha futura (now + 1 año) → el dueño
  llega a `/post/[slug]` pero el post NO aparece en el home; "Publish now" (sin
  fecha) → SÍ aparece en el home de inmediato.

## Decisiones documentadas

- **Fecha pasada → publica ya** (no se rechaza). Es más amable que un error:
  el usuario quería "publicar", una fecha en el pasado significa "ahora". Solo
  la fecha **no parseable** (form manipulada) devuelve error claro. Margen de
  60s para absorber el desfase entre la elección "para ya" del usuario (el
  `datetime-local` no tiene segundos) y la llegada al servidor.
- **Zona horaria:** el `datetime-local` envía hora LOCAL sin zona
  (`'2026-09-01T14:30'`); `new Date(value)` la interpreta en la zona del
  **servidor**, la misma con la que `formatPostDate` renderiza `published_at`
  — lo que el escritor elige y lo que ve el lector coinciden.
- **Precarga al editar draft:** los drafts NO tienen `published_at`
  (`getDraftForEdit` no lo trae), así que el control arranca **vacío** al
  reabrir un draft; el usuario reelige al publicar. Documentado como opcional
  en el enunciado.
- **`database.types.ts`:** la migración solo cambia una policy de RLS, no el
  schema → los tipos generados son IDÉNTICOS (solo difieren en formato
  neostandard del raw de `gen types`); el archivo committeado sigue coherente.
  La migración queda versionada igualmente.

## Verificación

- `./init.sh` → **VERDE**. Lint, typecheck, cero hex fuera de globals.css,
  **713 unit** (was 703, +10).
- `pnpm test:int` → **VERDE**, **145 int** (was 134, +11 de
  scheduled-publish).
- `pnpm build` → **OK**.
- `pnpm exec playwright test e2e/scheduled-publish.spec.ts --workers=2` →
  **2 passed** (desktop), 2 skipped (mobile, por diseño).
- `./init.sh --full` (`--workers=2`) → todo verde salvo **1 fallo ajeno**:
  `e2e/a11y-seo.spec.ts:21` (deuda preexistente DETERMINISTA de la f28, foco
  en h1 tras navegar a /authors; documentada en `progress/history.md` y en el
  enunciado, NO se toca aquí). El resto: **108 passed**, 27 skipped. Mi feature
  no añade fallos nuevos.

## Fidelidad visual

No se pudo usar MCP `pencil` en esta sesión (las herramientas
`get_editor_state`/`batch_get`/`get_screenshot` no estaban cargadas). El control
de fecha reutiliza EXACTAMENTE el contenedor que la f10 derivó del frame Mkyd0
para "Publish date" (caja `border-subtle` + radius + icono de calendario): el
icono ahora lo aporta el propio `datetime-local` nativo en vez de un
`<Calendar>` decorativo, y el texto estático "Publish now" pasa a ser el value
del input (vacío) con la ayuda "Publishes now". Misma estructura, mismos tokens,
sin desviación de layout/color/tipografía. Recomendación al reviewer: validar
contra `get_screenshot(Mkyd0)` la caja PUBLISH DATE del sidebar.
