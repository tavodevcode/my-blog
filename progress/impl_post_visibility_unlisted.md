# Feature 40 — post_visibility_unlisted

Implementer. Activar el radio Unlisted del editor: un post unlisted sigue siendo
`status='published'` (legible por link directo) pero NO aparece en ningún listado.

## Migración (aditiva)

`supabase/migrations/20260616120000_post_visibility.sql`:

- `create type public.post_visibility as enum ('public', 'unlisted')`.
- `alter table public.posts add column visibility public.post_visibility not null default 'public'`.
- NO se toca la policy RLS de select: `posts_select_published_or_own` ya deja
  un unlisted legible por slug (sigue siendo published). El ocultamiento vive en
  las queries de listado, no en RLS — como pide la feature.
- Default `'public'` + not null: los posts existentes (seed + e2e) quedan
  públicos sin backfill. Aplicada limpia con `pnpm db:reset`.

## Tipos regenerados

`pnpm exec supabase gen types typescript --local > src/lib/supabase/database.types.ts`
con el stack local arriba, luego `pnpm exec eslint --fix` para que el formato
(comillas simples) coincida con neostandard como el resto del archivo. Diff neto:
+5 líneas (la columna `visibility` en Row/Insert/Update + el enum
`post_visibility: 'public' | 'unlisted'` y su tupla de constantes). Committeado.

## Queries de listado filtradas a visibility='public'

Añadido `.eq('visibility', 'public')` (o el equivalente sobre el embed):

- `get-feed-posts.ts`
- `get-featured-posts.ts`
- `get-author-posts.ts`
- `get-topic-with-posts.ts`
- `search-posts.ts`
- `get-authors-directory.ts` (conteo `posts(count)` + join de claps `post.visibility`)
- `get-topics-directory.ts` (conteo embebido)
- `get-sitemap-posts.ts` (→ alimenta `src/app/sitemap.ts`: unlisted fuera del sitemap)

Por **consistencia** (que el stat "N stories" del perfil/búsqueda coincida con el
grid, que también excluye unlisted) se filtró igualmente, aunque la feature solo
nombraba los dos directorios:

- `get-author-stats.ts` (stat del Author Profile)
- `search-authors.ts` (conteo "Wrote N stories" en /search)
- `get-top-topics.ts` (sugerencias TRY del empty state de /search)

**NO** se filtró:
- `get-post-by-slug.ts` — el link directo a un unlisted DEBE funcionar (intacto).
- `get-writer-stories.ts` — dashboard del DUEÑO: ve sus propios posts (incl.
  unlisted), es su contenido.
- `get-library-bookmarks.ts` — si guardaste un unlisted (tenías el link), sigue
  en tu biblioteca.

## Editor: habilitar y persistir Unlisted

- `write-editor.tsx`: quitado `disabled` y el `title='...not supported yet'` del
  radio Unlisted; ambos radios CONTROLADOS por un nuevo estado `visibility`
  (mismo motivo que título/cuerpo: React 19 resetea no-controlados tras una form
  action). Precarga `initialDraft.visibility`. `WriteEditorInitialDraft` gana el
  campo `visibility`. Estilo del Unlisted alineado al Public (radio
  `accent-accent-primary`, label semibold) ahora que está activo.
- `posts.ts`: `readVisibility()` lee `formData.get('visibility')`, valida
  `'public'|'unlisted'` y cae a `'public'` ante valor ausente/ajeno (form
  manipulada). `readFields` lo expone; `saveDraft` y `publishPost` lo persisten
  en el `row` de INSERT/UPDATE. Tipo `PostVisibility` exportado y reusado por el
  editor.
- `get-draft-for-edit.ts`: `visibility` en el SELECT (entra en `DraftForEdit`).
- `(editor)/write/page.tsx`: pasa `row.visibility` al `initialDraft`.

## Nota técnica (PostgREST batch insert)

Un INSERT por lotes de PostgREST con keys mixtas (una fila con `visibility`,
otra sin) rellena las ausentes con NULL en vez de aplicar el DEFAULT, lo que
viola el not-null. Por eso los tests de integración que insertan lotes ponen
`visibility` explícito en TODAS las filas. Las actions reales insertan UNA fila
y además ya mandan siempre `visibility`, así que están a salvo.

## Tests

- **Unit** (`write-editor.test.tsx`): Unlisted habilitado, selección de Unlisted
  envía `visibility=unlisted`, draft unlisted precarga el radio; ajustados los
  dos tests que asumían el radio `disabled`. `write/page.test.tsx` añade
  `visibility` al mock del draft. 703 unit tests verdes (700 + 3).
- **Integración nuevo** (`post-visibility.int.test.ts`): un published+unlisted NO
  aparece en feed/featured/author/topic/search/sitemap ni en los conteos de
  directorios/stats, PERO getPostBySlug SÍ lo devuelve; el public aparece en
  todos; RLS: anon lee el unlisted por slug (sigue published).
- **Integración ajustados**: `get-draft-for-edit.int.test.ts` (assert visibility +
  draft unlisted), y los conteos independientes de
  `get-topics-directory` / `get-authors-directory` / `search-authors` /
  `get-featured-posts` ahora filtran `visibility='public'` para reflejar el nuevo
  contrato de las queries (si no, un unlisted publicado por E2E los rompía).
  134 int tests verdes.
- **E2E nuevo** (`post-visibility.spec.ts`, reusa el patrón de write.spec):
  publicar como Unlisted → `/post/[slug]` responde 200 pero no aparece en
  `#latest` del home ni en /search; control: publicar como Public SÍ aparece en
  el feed. `--workers=2`, desktop-1440 (mobile skip por la sidebar solo-desktop,
  igual que write.spec). Timeout de 15s en la navegación de Publish (server
  action + redirect bajo carga de la suite completa).

## Resultado de verificación

- `./init.sh`: **verde** (lint + typecheck + 703 unit + cero hex).
- `./init.sh --full`: build OK, **134 int verdes**, E2E: mi `post-visibility.spec`
  y `library.spec` pasan; quedan 2 fallos AJENOS a la feature:
  - `a11y-seo.spec.ts:21` — flake documentado en el enunciado (ajeno).
  - `mobile-extended.spec.ts:76` (scroll horizontal /dashboard a 390px) — flake
    de contención: PASA en aislamiento; mi feature no toca el layout mobile del
    dashboard.
  Verificado: ambos fallos no relacionados con visibility (re-run aislado:
  `post-visibility.spec` 2/2 verde; `mobile-extended.spec.ts:76` verde aislado).

## Archivos

Migración: `supabase/migrations/20260616120000_post_visibility.sql`
Tipos: `src/lib/supabase/database.types.ts`
Queries: get-feed-posts, get-featured-posts, get-author-posts,
get-topic-with-posts, search-posts, get-authors-directory, get-topics-directory,
get-sitemap-posts, get-author-stats, search-authors, get-top-topics,
get-draft-for-edit (todos en `src/lib/queries/`)
Action: `src/lib/actions/posts.ts`
Editor: `src/components/ui/write-editor.tsx`, `src/app/(editor)/write/page.tsx`
Tests: `src/lib/queries/post-visibility.int.test.ts`, `e2e/post-visibility.spec.ts`
+ ajustes en los tests listados arriba.
