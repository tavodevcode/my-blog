# Informe de implementación — feature 4: supabase_schema_seed

- **Fecha:** 2026-06-11
- **Agente:** implementer
- **Estado:** implementación completa, pendiente de review (status sigue `in_progress`)

## Archivos creados / modificados

| Archivo | Cambio |
|---|---|
| `supabase/migrations/20260611080000_initial_schema.sql` | NUEVO — esquema completo: tablas, enum, triggers, grants, RLS |
| `supabase/seed.sql` | NUEVO — 6 autores, 9 topics, 21 posts published + 2 drafts, post_topics, claps, bookmarks |
| `src/lib/supabase/database.types.ts` | NUEVO — generado con `pnpm exec supabase gen types typescript --local` (385 líneas), formateado con `eslint --fix` |
| `src/lib/supabase/int-test-helpers.ts` | NUEVO — clientes reales (anon / admin / signInAs) SOLO para tests de integración |
| `src/lib/supabase/seed.int.test.ts` | NUEVO — 5 tests: conteos y completitud del seed vistos por anon |
| `src/lib/supabase/rls.int.test.ts` | NUEVO — 11 tests: políticas RLS (anon, drafts, ajenos, dueño, bookmarks) |
| `src/lib/supabase/auth.int.test.ts` | NUEVO — 3 tests: sign-in del seed + trigger handle_new_user en signup nuevo |
| `.env.example` | `SEED_USER_PASSWORD=gusblog-dev-2026` + emails del seed documentados |
| `progress/current.md` | bitácora actualizada |

No se tocó nada más de `src/` (la feature no tiene UI). Los tests viven en
`src/lib/supabase/` porque `vitest.int.config.ts` solo incluye
`src/**/*.int.test.ts` y la convención del repo es tests colocados.

## Decisiones de esquema

- **Enum `public.post_status`** (`draft` | `published`) en vez de text+check:
  queda tipado en `database.types.ts` como union literal.
- **`profiles.id` = FK a `auth.users` con `on delete cascade`** (1:1). Username
  único con check de longitud 3–39.
- **`posts`**: slug único, check `posts_published_requires_date`
  (published ⇒ `published_at not null`). Índices en `author_id` y
  `(status, published_at desc)` (orden del feed).
- **`post_topics`**: PK compuesta (post_id, topic_id) + índice por topic_id.
- **`claps`**: una fila por (post, user) con `count` 1–50 (estilo Medium,
  permite múltiples claps acumulados) y `unique (post_id, user_id)`.
- **`bookmarks`**: PK compuesta (post_id, user_id).
- **Triggers**: `set_updated_at` (profiles, posts) y `handle_new_user`
  (AFTER INSERT en `auth.users`, SECURITY DEFINER con `search_path = ''`).
  Crea el profile con `username`/`name`/`avatar_url` de `raw_user_meta_data`,
  con fallback al prefijo del email y sufijo anti-colisión de username (no
  aborta el signup si el username ya existe).
- **Grants explícitos** además de RLS: el default implícito de
  `auto_expose_new_tables` cambió el 2026-05-30, así que no se confía en
  grants automáticos. `topics` no tiene grants de escritura (solo
  seed/service_role).

## RLS (resumen de policies)

| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| profiles | pública | dueño (`auth.uid() = id`) | dueño | — (cascada con auth.users) |
| topics | pública | — | — | — |
| posts | `published` OR dueño | dueño (`author_id = auth.uid()`) | dueño | dueño |
| post_topics | si el post es visible | dueño del post | — | dueño del post |
| claps | pública | dueño | dueño | dueño |
| bookmarks | solo dueño | dueño | — | dueño |

`auth.uid()` envuelto en `(select auth.uid())` en todas las policies (initplan,
mejor rendimiento).

## Credenciales del seed (documentadas en .env.example)

- Password compartida: `SEED_USER_PASSWORD=gusblog-dev-2026`
- Usuarios (UUIDs fijos deterministas, `auth.users` + `auth.identities`):
  `maya.linde@gusblog.dev` (mayalinde), `elias.vera@gusblog.dev` (eliasvera),
  `juno.kade@gusblog.dev` (junokade), `iris.okafor@gusblog.dev` (irisokafor),
  `tomas.rey@gusblog.dev` (tomasrey), `sara.lowe@gusblog.dev` (saralowe).
- Los profiles NO se insertan en el seed: los crea el trigger
  `handle_new_user` a partir de los metadatos (el seed solo añade las bios).
  Esto verifica el trigger en cada `db:reset`.
- Contenido: 9 topics, 21 posts published (2026-01-05 → 2026-06-01, todos con
  cover de `public/images/` y ≥1 topic) + 2 drafts (junokade, saralowe) para
  probar RLS; 6 claps y 4 bookmarks de ejemplo. Avatares también de
  `public/images/`.

## Verificación ejecutada

- `pnpm db:reset` → verde, dos veces (determinista). Conteos verificados por
  psql: 6 profiles (creados por el trigger), 9 topics, 21 published, 2 drafts,
  32 post_topics, 6 claps, 4 bookmarks, 6 auth.users, 6 identities.
- `pnpm exec supabase gen types typescript --local > src/lib/supabase/database.types.ts`
  → generado y en el working tree (el commit git lo hace el humano).
- `pnpm test:int` → **3 archivos, 19 tests, todos verdes** (~0.8s). Cubren:
  - conteos/completitud del seed como anon (≥6 autores, ≥8 topics, ≥20
    published con cover `/images/...`, todo published con topic, claps públicos)
  - RLS: anon no ve drafts ni bookmarks y no puede insertar; el autor ve sus
    drafts; update/delete ajenos afectan 0 filas (y el post queda intacto);
    el dueño crea/actualiza/borra su post (se limpia al final); nadie inserta
    con `author_id` ajeno; bookmarks solo propios.
  - auth: los 6 usuarios del seed hacen sign-in con la password documentada;
    el profile de maya tiene los datos del trigger; un signup nuevo crea su
    profile automáticamente (cleanup vía admin `deleteUser`).
- `./init.sh` → **verde** (lint, typecheck, 26 unit tests, cero hex, arnés).
- Stack local **queda arriba** para el reviewer (`pnpm exec supabase status` OK).

## Notas para el reviewer

- `int-test-helpers.ts` importa `@supabase/supabase-js` directamente: es
  intencional y SOLO para tests de integración (clientes reales, sin mocks).
  La regla "ningún componente importa supabase-js" aplica a componentes; los
  clientes `@supabase/ssr` de la app llegan con la feature 5.
- Los fallbacks de URL/keys en el helper son los valores deterministas del
  stack local ya documentados como seguros en `.env.example` (no hay `.env`
  en el repo y `vitest.int.config.ts` no carga dotenv); `process.env` los
  puede sobreescribir.
- Los tests hacen ~10 sign-ins por corrida; el rate limit local es 30/5min
  por IP. Si se ejecuta la suite >3 veces en 5 minutos podría rozarse el
  límite (síntoma: error 429 en sign-in; esperar y relanzar).
- Para verificar: `pnpm db:reset && pnpm test:int && ./init.sh` (o
  `./init.sh --full`, que además corre build y e2e).
