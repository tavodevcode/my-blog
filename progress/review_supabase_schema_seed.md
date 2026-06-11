# Review — feature 4 (supabase_schema_seed)

**Veredicto:** APPROVED

- **Fecha:** 2026-06-11
- **Agente:** reviewer
- **Tipo:** feature de DATOS (sin UI ni diseño Pencil → protocolo visual N/A)
- Todo lo listado abajo fue **ejecutado por el reviewer**, no tomado del informe del implementer.

## Acceptance criteria (evidencia de ejecución real)

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| 1 | `pnpm db:reset` verde desde cero | ✅ | Ejecutado: aplica `20260611080000_initial_schema.sql` + `seed.sql`, "Finished supabase db reset on branch main" sin errores |
| 2 | RLS: anon solo lee published; escritura solo del dueño, demostrado por test int | ✅ | `rls.int.test.ts` (11 tests) verde; además verificado por psql: las 6 tablas con `rls=true` (profiles 3 policies, topics 1, posts 4, post_topics 3, claps 4, bookmarks 3) |
| 3 | Usuarios del seed hacen sign-in con la password de `.env.example` | ✅ | `auth.int.test.ts` verde: los 6 emails `@gusblog.dev` inician sesión con `SEED_USER_PASSWORD=gusblog-dev-2026` (documentada en `.env.example:13`) |
| 4 | `database.types.ts` generado con `supabase gen types` y sin edición manual | ✅ | Regenerado por el reviewer con `pnpm exec supabase gen types typescript --local`, formateado con `eslint --fix` (mismo proceso del implementer) y comparado con `diff`: **NO DRIFT** (idéntico byte a byte) |
| 5 | Tests int verifican conteos del seed y RLS; `pnpm test:int` verde | ✅ | Ejecutado: **3 archivos, 19/19 tests verdes** (~0.5s). `seed.int.test.ts` (5), `rls.int.test.ts` (11), `auth.int.test.ts` (3) |

## Verificaciones adicionales ejecutadas

- **Conteos del seed (psql tras db:reset):** profiles=6, topics=9, posts published=21, drafts=2, post_topics=32, claps=6, bookmarks=4, auth.users=6, identities=6. Cumple 6+/8+/20+.
- **Covers y avatares:** las 29 rutas `/images/*.png` referenciadas en `seed.sql` existen en `public/images/` (verificado archivo a archivo).
- **Esquema vs description:** profiles (FK `auth.users` on delete cascade, username único con check 3–39, name, bio, avatar_url), topics (name, slug único, description), posts (author_id FK, slug único, excerpt, content, cover_image, enum `post_status` draft|published, published_at + check `posts_published_requires_date`), post_topics (PK compuesta), claps (unique post/user, count 1–50), bookmarks (PK compuesta). Trigger `handle_new_user` AFTER INSERT en auth.users, SECURITY DEFINER con `search_path = ''` y anti-colisión de username. Índices razonables para el feed.
- **Coherencia RLS:** anon no ve drafts ni bookmarks (tests lo prueban con la API real); topics sin policies de escritura (gestión solo por seed/service_role — coherente); el grant `select` de bookmarks a anon es inocuo porque la policy restringe a `authenticated` dueño (test: anon ve `[]`).
- **`./init.sh`** → verde completo (arnés, feature_list válido, cero hex fuera de globals.css, lint, typecheck, 26 unit tests). Ejecutado por el reviewer.
- **Sin mocks:** los 3 tests int usan clientes reales (`int-test-helpers.ts`) contra el stack local, conforme a `docs/verification.md` nivel 3.
- **Scope:** la feature solo toca `supabase/migrations/`, `supabase/seed.sql`, `src/lib/supabase/*` (types + tests int + helper), `.env.example` y `progress/`. Sin cambios en `public/`, `e2e/` ni `ejemplo-harness-subagentes-main/` (git status limpio en esos paths). Los archivos de `src/components/` y styleguide presentes en el working tree pertenecen a la feature 2 (done, ya revisada), no a esta.
- **Limpieza:** sin `console.log`, `TODO` ni `FIXME` en los archivos nuevos. Único lockfile: `pnpm-lock.yaml`.
- **Nota sobre `int-test-helpers.ts`:** importa `@supabase/supabase-js` directo; es aceptable — vive en `lib/`, es exclusivo de tests int y la regla de arquitectura prohíbe el import directo en **componentes**. Las keys hardcodeadas como fallback son las deterministas del stack local, ya documentadas como seguras en `.env.example`.

## Checkpoints (los que aplican a datos)

- C1: [x] — arnés completo; `./init.sh` exit 0 (ejecutado).
- C2: [x] — exactamente 1 feature `in_progress` (la 4); `progress/current.md` describe la sesión activa.
- C3: [x] — toda tabla de `supabase/migrations/` tiene RLS + policies (verificado en pg_policy); ningún componente importa supabase-js; cero hex fuera de globals.css (init.sh); único lockfile pnpm; `ejemplo-harness-subagentes-main/` intacto; sin console.log/TODOs.
- C4: [x] — lint y typecheck limpios; `pnpm test:unit` 26 verdes; `pnpm test:int` 19 verdes (nivel 3 ejecutado por el reviewer). E2E no aplica (sin flujo de UI todavía).
- C5: [x] — sin archivos basura nuevos; estado de la feature reflejado correctamente (queda `in_progress` hasta que el leader la cierre con este review).

## Fidelidad visual

**N/A** — feature de datos, sin frame Pencil asociado.

## Observaciones no bloqueantes

1. El criterio 4 dice "queda committeado": `database.types.ts` (y el resto de la feature) está en el working tree sin commit. Es el flujo de este repo (el commit lo hace el humano/leader al cerrar, igual que en las features 1–2). Acción para el leader: incluirlo en el commit de cierre.
2. Rate limit local de auth (30 sign-ins/5min): la suite hace ~10 por corrida; ejecutar `pnpm test:int` más de 3 veces en 5 minutos puede dar 429. Documentado por el implementer; no afecta a CI ni a corridas normales.

## Estado del entorno al cerrar el review

Stack local de Supabase **arriba** (`pnpm exec supabase status` OK), DB recién reseteada con el seed determinista.
