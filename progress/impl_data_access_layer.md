# Informe de implementación — Feature 5: data_access_layer

- **Fecha:** 2026-06-11
- **Agente:** implementer
- **Estado:** implementación completa, pendiente de review (sigue `in_progress`)
- **Tipo:** datos/infra (sin UI → no aplica protocolo de fidelidad visual)

## Archivos creados

### Clientes @supabase/ssr (`src/lib/supabase/`)

| Archivo | Qué es |
|---|---|
| `config.ts` | `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` con fallbacks a los valores deterministas del stack local (mismo criterio y valores que `.env.example` / `int-test-helpers.ts` de la f4). Referencias `process.env.NEXT_PUBLIC_*` literales para el inlining de Next. |
| `server.ts` | `createClient()` async con `createServerClient` + cookies de `next/headers` (patrón oficial: `getAll`/`setAll`, try/catch en `setAll` para Server Components). Exporta `TypedSupabaseClient = SupabaseClient<Database>`, el tipo que reciben todas las queries. |
| `client.ts` | `createClient()` con `createBrowserClient<Database>` para Client Components. |
| `middleware.ts` | `updateSession(request)`: patrón oficial (`getAll`/`setAll` sobre request+response, `getUser()` inmediatamente después de crear el cliente, sin lógica intermedia). **No** protege rutas: eso llega con la f8 (`auth_sign_in_up`). |

### Middleware de Next

- `src/middleware.ts`: llama a `updateSession` con matcher que excluye
  `_next/static`, `_next/image`, favicon y assets por extensión. Next 16.2.9
  sigue soportando `middleware.ts` (la convención del repo, ver
  `docs/architecture.md`); existe `proxy.ts` como alternativa pero no se usó.

### Queries tipadas (`src/lib/queries/`, una por archivo según conventions)

| Archivo | Función | Notas |
|---|---|---|
| `post-summary.ts` | `POST_SUMMARY_SELECT` | Fragmento de select compartido (shape "post card": post + autor + topics). |
| `get-feed-posts.ts` | `getFeedPosts(supabase, {limit=20, offset=0})` | published, `published_at` desc, paginación con `range`. Exporta tipo `FeedPost`. |
| `get-featured-posts.ts` | `getFeaturedPosts(supabase, limit=3)` | Ver decisión 2. Exporta `FeaturedPost` (incluye `clapTotal`). |
| `get-post-by-slug.ts` | `getPostBySlug(supabase, slug)` | Detalle (+`content`, +bio del autor). `maybeSingle` → `null` si no existe o es draft → la página hará `notFound()`. |
| `get-author-by-username.ts` | `getAuthorByUsername(supabase, username)` | `null` si no existe. |
| `get-author-posts.ts` | `getAuthorPosts(supabase, authorId)` | published del autor, desc. |
| `get-topics.ts` | `getTopics(supabase)` | Orden alfabético. |
| `get-topic-with-posts.ts` | `getTopicWithPosts(supabase, slug)` | Topic + posts published vía `post_topics!inner ()`; `null` si el slug no existe. |
| `search-posts.ts` | `searchPosts(supabase, query)` | `ilike` (case-insensitive) sobre título y excerpt con `.or()`, solo published, desc. Query vacía → `[]`. Sanitiza los caracteres reservados de la gramática `or()` de PostgREST. |

### Archivo modificado de la f4

- `src/lib/supabase/int-test-helpers.ts`: ahora importa/reexporta
  `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` desde `./config` (una sola
  fuente de los valores locales; sin cambio de comportamiento ni de API).

## Decisiones de diseño

1. **Inyección del cliente por parámetro.** Todas las queries reciben
   `TypedSupabaseClient` como primer argumento en vez de crear el cliente
   dentro. Razón: `lib/supabase/server.ts` depende de `cookies()` de
   `next/headers` (solo existe en request scope de Next), y la convención
   manda testear las queries contra el stack real **sin mocks**. Las páginas
   harán `const supabase = await createClient()` y pasarán el cliente; los
   tests pasan el cliente anon real de `int-test-helpers`.
2. **`getFeaturedPosts` = posts published con más claps acumulados** (empate:
   más reciente primero). El esquema de la f4 no tiene flag editorial de
   "featured", así que el criterio es el aplauso de los lectores, calculado
   en memoria sobre el embed `claps (count)` (volumen de blog personal; si
   crece, se migra a vista/RPC). Documentado en el propio archivo.
3. **Hint de FK en los embeds de autor** (`profiles!posts_author_id_fkey`):
   sin él PostgREST falla con "more than one relationship found" porque
   además de la FK directa existen rutas m2m posts↔profiles vía `claps` y
   `bookmarks`. Lo descubrió el primer run de los tests de integración.
4. **Filtros `status = 'published'` explícitos** en feed/featured/detalle/
   autor/topic/búsqueda aunque RLS ya lo garantice para anon: las firmas son
   coherentes también cuando el cliente es de un usuario autenticado (que sí
   puede ver sus propios drafts por RLS).
5. **Errores**: las queries lanzan `Error` con prefijo del nombre de la query
   si PostgREST devuelve error; "no encontrado" se modela con `null`
   (`maybeSingle`), nunca con excepción, para encajar con `notFound()`.
6. **Test del middleware sin tocar formatos internos a mano**: las cookies de
   sesión se generan con la propia `@supabase/ssr` (cliente con cookie jar
   `Map` en memoria + sign-in real); para simular caducidad se reescribe
   `expires_at` usando los helpers públicos de la librería
   (`combineChunks`/`createChunks`/`stringFromBase64URL`/`stringToBase64URL`).
7. **Tipos derivados** (`FeedPost`, `PostDetail`, `Author`, `Topic`, …) se
   exportan vía `Awaited<ReturnType<…>>` para que los consumidores (features
   6+) no necesiten importar nada de `@supabase/supabase-js`.

## Tests (todos de integración, contra el seed local, sin mocks)

- `src/lib/queries/*.int.test.ts`: uno por query (8 archivos). Cubren:
  contenidos y orden exactos del seed, paginación sin solape, embeds de autor
  y topics, `null` para slug/username inexistente, drafts invisibles para
  anon, case-insensitivity de `searchPosts` (`mapas` ≡ `MAPAS`), búsqueda por
  excerpt, query vacía, y tolerancia a caracteres reservados de PostgREST.
- `src/lib/supabase/middleware.int.test.ts`: (1) ruta pública sin sesión pasa
  con 200 y sin escribir cookies; (2) sesión vigente no se cierra; (3) sesión
  con access token caducado se **refresca** y la respuesta lleva las cookies
  renovadas (access token distinto, `expires_at` futuro).

## Verificación

`pnpm db:reset` → verde (migración + seed desde cero).

`pnpm test:int` (stack local arriba):

```
Test Files  12 passed (12)
     Tests  47 passed (47)
  Duration  633ms
```

`./init.sh`:

```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
 Test Files  6 passed (6)
      Tests  26 passed (26)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

Invariante de arquitectura (lo que verificará el reviewer con grep):
`grep -rn "@supabase/supabase-js\|@supabase/ssr" src/ | grep -v "^src/lib/supabase/"`
→ **0 resultados** (todo import de supabase vive en `src/lib/supabase/`).

Stack local queda **arriba** (`pnpm exec supabase status` OK).

## Hallazgos / notas para el reviewer

- Sin bugs de esquema detectados en la f4.
- `src/middleware.ts` no añade protección de rutas (scope de la f8); solo
  refresh de sesión, como pide el acceptance.
- Sugerencia para el reviewer: `./init.sh --full` ejercita además
  test:int + build + e2e con el middleware activo.
