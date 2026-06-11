# Review — feature 5 `data_access_layer`

**Veredicto:** APPROVED

- **Fecha:** 2026-06-11
- **Reviewer:** agente reviewer (solo lectura)
- **Tipo:** datos/infra — sin UI, no aplica protocolo de fidelidad visual
- **Evidencia:** todos los comandos de abajo ejecutados por el reviewer en este worktree, stack Supabase local arriba (queda arriba)

## Acceptance criteria — verificación con evidencia

### 1. `lib/supabase/{server,client,middleware}.ts` siguen el patrón @supabase/ssr — CUMPLE

- `src/lib/supabase/server.ts`: `createServerClient<Database>` con cookies
  `getAll`/`setAll` de `next/headers`, try/catch en `setAll` para Server
  Components, cliente nuevo por request. Patrón oficial exacto.
- `src/lib/supabase/client.ts`: `createBrowserClient<Database>`. Correcto.
- `src/lib/supabase/middleware.ts`: `updateSession` con `getAll`/`setAll`
  sobre request+response (recrea `NextResponse.next({ request })` en `setAll`,
  como manda la doc oficial) y `supabase.auth.getUser()` inmediatamente
  después de crear el cliente, sin lógica intermedia (comentario lo advierte).
  No protege rutas — correcto, eso es scope de la f8.
- `src/middleware.ts`: delega en `updateSession`; matcher excluye
  `_next/static`, `_next/image`, favicon y assets por extensión (patrón
  oficial Supabase/Next).
- `src/lib/supabase/config.ts`: fallbacks deterministas del stack local,
  consistentes con `.env.example` (ya committeados en f4); referencias
  `process.env.NEXT_PUBLIC_*` literales para el inlining. Razonable y
  documentado.

### 2. Queries tipadas, sin `@supabase/supabase-js` en componentes — CUMPLE

Las 8 queries existen en `src/lib/queries/` (un archivo por query,
kebab-case, nombres `get*`/`search*` según conventions):
`get-feed-posts.ts`, `get-featured-posts.ts`, `get-post-by-slug.ts`,
`get-author-by-username.ts`, `get-author-posts.ts`, `get-topics.ts`,
`get-topic-with-posts.ts`, `search-posts.ts` + `post-summary.ts` (select
compartido).

- Todas reciben `TypedSupabaseClient = SupabaseClient<Database>` (tipado con
  `database.types.ts`). Tipos derivados exportados (`FeedPost`,
  `FeaturedPost`, `PostDetail`, `Author`, `Topic`, `TopicWithPosts`,
  `SearchPost`) vía `Awaited<ReturnType<…>>`: los consumidores no necesitan
  importar nada de supabase-js.
- `grep -rn ": any\|<any>\|as any\| any\[\]\|any," src/lib/` → 0 resultados.
- `grep -rn "@supabase/supabase-js\|@supabase/ssr" src/ | grep -v "^src/lib/supabase/"`
  → **0 resultados**. El único import de supabase-js fuera de los clientes es
  `int-test-helpers.ts`, que vive DENTRO de `src/lib/supabase/` (permitido por
  architecture.md: "solo a través de src/lib/").
- Ningún archivo de `src/components/` ni `src/app/` importa los clientes
  (verificado con grep; los componentes de f2 son puros).

### 3. Cada query tiene test de integración contra el seed — CUMPLE

8 archivos `*.int.test.ts` colocados junto a cada query, sin mocks, cliente
anon real de `int-test-helpers`. Verifican contenidos/orden exactos del seed
(slugs y fechas concretas), embeds de autor/topics, paginación sin solape,
`null` para slug/username/topic inexistente, drafts invisibles para anon,
y query vacía. No son tests de "no explota": comprueban resultados concretos.

- `searchPosts` es **case-insensitive** (`ilike` vía `.or()` sobre título y
  excerpt): test explícito `mapas` ≡ `MAPAS`
  (`search-posts.int.test.ts:10-18`), más búsqueda por excerpt, orden desc,
  drafts excluidos y tolerancia a caracteres reservados de la gramática
  `or()` de PostgREST (sanitización en `toIlikePattern`, no rompe seguridad
  porque PostgREST parametriza).

### 4. El middleware refresca sesión sin romper rutas públicas — CUMPLE

`src/lib/supabase/middleware.int.test.ts` (integración real, sin mocks):

1. Ruta pública sin sesión → 200 y **cero** cookies `sb-*` escritas.
2. Sesión vigente (sign-in real de `sara.lowe@gusblog.dev`) → 200, la cookie
   de sesión nunca se borra.
3. Access token caducado (reescrito con los helpers públicos de
   `@supabase/ssr`: `combineChunks`/`createChunks`/`stringTo/FromBase64URL`,
   sin tocar formatos internos a mano) → la respuesta lleva la sesión
   **renovada**: access token distinto y `expires_at` futuro.

Técnica del test sólida: las cookies las genera la propia librería con un
cookie jar `Map`, así el test no depende del formato interno.

### 5. `./init.sh` y `pnpm test:int` verdes — CUMPLE (ejecutado por el reviewer)

```
pnpm db:reset      → verde (migración + seed desde cero)
pnpm test:int      → Test Files 12 passed (12) / Tests 47 passed (47)
./init.sh          → [OK] Entorno listo. EXIT=0
                     (cero hex, lint, typecheck, unit 6 files / 26 tests)
./init.sh --full   → EXIT=0 (extra, no exigido por el acceptance):
                     supabase arriba, test:int, build de producción y E2E
                     verdes CON el middleware activo
```

## Scope y limpieza

- Archivos de la f5 (timestamps 01:12–01:16): `src/lib/supabase/{config,server,client,middleware}.ts`,
  `src/lib/queries/*` (17 archivos), `src/middleware.ts`,
  `src/lib/supabase/middleware.int.test.ts`, y modificación mínima de
  `src/lib/supabase/int-test-helpers.ts` (reexporta config; documentado).
- **No** tocó `supabase/migrations/`, `supabase/seed.sql`,
  `database.types.ts`, `.env.example`, `public/`, `e2e/` ni componentes UI
  (todos con timestamps de f2/f4, 00:24–00:54).
- `ejemplo-harness-subagentes-main/` intacto (`git status` limpio ahí).
- Sin `console.log`, sin TODOs, sin archivos basura nuevos.
- `progress/current.md` actualizado en tiempo real por el implementer.

## Hallazgo del implementer: hint `profiles!posts_author_id_fkey` — BIEN RESUELTO

Verificado contra `supabase/migrations/20260611080000_initial_schema.sql:42`:
`author_id uuid not null references public.profiles (id)` genera la
constraint autonombrada `posts_author_id_fkey`. Como `claps` y `bookmarks`
también enlazan posts↔profiles, PostgREST ve múltiples rutas de embed y el
hint es necesario. Está documentado en `src/lib/queries/post-summary.ts`,
en el informe del implementer y en la bitácora. Resolución correcta.

## Observaciones no bloqueantes

1. `getAuthorPosts` no exporta tipo derivado (los demás sí); su shape es el
   mismo `FeedPost` del select compartido. Cosmético.
2. `getFeaturedPosts` suma claps en memoria sobre todos los published;
   trade-off documentado en el archivo (migrar a vista/RPC si crece). OK
   para el volumen del proyecto.

## Checkpoints (CHECKPOINTS.md, lo aplicable a este cierre)

- C1 (arnés completo, init.sh exit 0): [x]
- C2 (estado coherente: solo f5 in_progress; current.md describe la sesión): [x]
- C3 (arquitectura: capas, cero hex, sin supabase-js fuera de lib, RLS,
  sin console.log, solo pnpm-lock.yaml, ejemplo intacto): [x]
- C4 (verificación real: tests colocados, lint/typecheck limpios,
  test:unit 26 verdes, test:int reales sin mocks, --full verde): [x]
- C5 (cierre de sesión): pendiente del leader tras este review (marcar f5
  done, entrada en history.md, commit). Nada bloqueante detectado.

## Fidelidad visual

No aplica: feature de datos/infra sin UI ni frame Pencil asociado.

## Conclusión

Los 5 criterios de aceptación se cumplen con evidencia ejecutada por el
reviewer. El leader puede marcar la feature 5 como `done`.
