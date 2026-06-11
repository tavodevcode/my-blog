# Bitácora histórica (append-only)

> Cada vez que se cierra una sesión, su resumen se añade aquí.
> No edites entradas anteriores. Solo añades al final.

---

## 2026-06-10 — Bootstrap del proyecto
- **Agente:** Claude (Fable 5), sesión de bootstrap supervisada.
- **Stack decidido:** Next.js 16 (App Router) + TypeScript estricto + Tailwind 4 + Supabase local (CLI + Docker) + pnpm (npm/yarn prohibidos) + ESLint neostandard (sin Prettier) + Husky (pre-commit = ./init.sh) + Vitest/Testing Library + Playwright (desktop-1440 / mobile-390, Chromium).
- **Cambios:** scaffold Next.js en la raíz (`src/`, configs); arnés completo (CLAUDE.md, AGENTS.md, CHECKPOINTS.md, feature_list.json con 23 features, init.sh con modo --full, docs/{architecture,conventions,verification,design-map}.md, progress/, .claude/agents/{leader,implementer,reviewer}.md, .claude/settings.json con hooks pnpm); Supabase init + stack local validado (.env.example con claves locales deterministas, Mailpit :54324, Studio :54323); `images/` copiadas a `public/images/`; placeholder + 1 test unit + 1 smoke E2E.
- **Diseño:** nodeIds y 16 tokens de `my-blog.ui.lib.pen` verificados vía MCP pencil y registrados en `docs/design-map.md` (19 frames desktop + 18 mobile + componentes).
- **Verificación:** `./init.sh` verde (8 bloques) y `./init.sh --full` verde (12 bloques, incluye db local, build de producción y E2E contra `pnpm dev`).
- **Cierre:** arnés listo. Próximo: feature 1 (`design_tokens_fonts`) vía leader → implementer → reviewer.

---

## 2026-06-10 — Feature 1: design_tokens_fonts — DONE
- **Agentes:** leader → implementer → reviewer (APPROVED).
- **Qué se hizo:** bloque `@theme` en `src/app/globals.css` con los 16 tokens exactos del .pen (9 colores, 4 radios, 3 fuentes; verificados 1:1 contra `pencil get_variables`, evidencia en `progress/explore_design_tokens.md`); fuentes Playfair Display / Inter / Geist vía `next/font/google` en `src/app/layout.tsx` expuestas como `--font-heading` / `--font-body` / `--font-caption` (`@theme inline`); body con `surface-primary` + textura `public/images/paper-grain.png` con `background-blend-mode: multiply`; nueva ruta `/styleguide` (Server Component puro) con swatches de todos los tokens; 4 tests RTL colocados (`src/app/styleguide/page.test.tsx`). Fix de arnés: `afterEach(cleanup)` en `vitest.setup.ts` (RTL no auto-limpia con `globals: false`).
- **Verificación:** `./init.sh` verde (lint, typecheck, 5 tests unit, cero hex fuera de globals.css); runtime verificado por implementer y reviewer (curl: 9 swatches, fuentes y textura servidas). Fidelidad visual aprobada en modalidad valores (sin frame Pencil para /styleguide): 16/16 tokens idénticos.
- **Informes:** `progress/impl_design_tokens_fonts.md` (implementer) y `progress/review_design_tokens_fonts.md` (reviewer, veredicto APPROVED, sin cambios requeridos).
- **Cierre:** feature 1 → `done` en feature_list.json. Próximo: feature 2 (`ui_core_components`).

---

## 2026-06-10 — Feature 2: ui_core_components — DONE
- **Agentes:** leader (explore del frame Components vía MCP pencil) → implementer → reviewer (APPROVED).
- **Qué se hizo:** 4 componentes puros en `src/components/ui/` fieles al frame Components (gd7Nc): `button.tsx` (variant primary|secondary, efecto crayon con 2 paths SVG exactos del .pen, sombra `--shadow-crayon` 2px 3px 0, stroke interior, radius-full), `tag-pill.tsx` (accent-secondary, padding 5/14, trazo crayon), `avatar.tsx` (circular vía next/image, props src/alt/size, outline opcional) y `nav-link.tsx` (Inter 15, variante activa con squiggle SVG accent-primary y `aria-current="page"`). Vars adicionales en `globals.css` (`--color-crayon`, `--color-crayon-shadow`, `--color-text-inverse`, `--shadow-crayon`) porque los colores crayon no están tokenizados en el .pen; los 16 tokens de la feature 1 intactos. Sección "Componentes" en `/styleguide` con todas las variantes. 20 tests RTL nuevos colocados junto a cada componente (+ test de la sección en styleguide); total suite 26 tests verdes.
- **Verificación:** `./init.sh` verde (lint, typecheck, 6 files / 26 tests, cero hex fuera de globals.css, arnés 11/11). Fidelidad visual APROBADA: comparación componente a componente del implementer y capturas propias del reviewer (Playwright a 1440×900, close-ups 2x) contra los PNGs de referencia `progress/design-refs/` (EyXGJ, jMLFa, n2Hj0, fT0hS, tGju3, gd7Nc) — sin desviaciones de layout/color/tipografía.
- **Informes:** `progress/impl_ui_core_components.md` (implementer) y `progress/review_ui_core_components.md` (reviewer, veredicto APPROVED, sin cambios requeridos). Exploración del diseño en `progress/explore_ui_core_components.md`.
- **Cierre:** feature 2 → `done` en feature_list.json; dev server :3000 detenido. Próximo: feature 3 (`top_nav_footer_layout`).

---

## 2026-06-11 — Feature 4: supabase_schema_seed — DONE (feature 3 bloqueada)
- **Agentes:** leader → implementer → reviewer (APPROVED).
- **Qué se hizo:** migración inicial `supabase/migrations/20260611080000_initial_schema.sql` (tablas profiles, topics, posts, post_topics, claps, bookmarks + enum `post_status` draft|published + trigger `handle_new_user` SECURITY DEFINER con anti-colisión de username + RLS completa en las 6 tablas con grants explícitos + índices para el feed); `supabase/seed.sql` determinista (6 autores con password `SEED_USER_PASSWORD` documentada en `.env.example`, 9 topics, 21 posts published + 2 drafts, 32 post_topics, 6 claps, 4 bookmarks, covers/avatares de `public/images/` verificados archivo a archivo); types generados con `pnpm exec supabase gen types typescript --local` → `src/lib/supabase/database.types.ts` (reviewer regeneró y comparó: NO DRIFT); 3 archivos de tests de integración en `src/lib/supabase/` (`seed.int.test.ts`, `rls.int.test.ts`, `auth.int.test.ts` — 19 tests, sin mocks, contra el stack local real vía `int-test-helpers.ts`).
- **Verificación:** `pnpm db:reset` verde desde cero (x2, determinista); `pnpm test:int` 19/19 verde; `./init.sh` verde completo (lint, typecheck, 26 tests unit, cero hex fuera de globals.css). El reviewer re-ejecutó todo de forma independiente (db:reset, tests int, gen types + diff, conteos por psql, policies en pg_policy). Fidelidad visual N/A (feature de datos). Nota no bloqueante: el commit de la feature lo hace el humano/leader al cerrar, como en las features 1–2.
- **Informes:** `progress/impl_supabase_schema_seed.md` (implementer) y `progress/review_supabase_schema_seed.md` (reviewer, veredicto APPROVED).
- **Bloqueo feature 3 (`top_nav_footer_layout`) → `blocked`:** el MCP pencil de esta sesión (instancia VS Code) perdió el `.pen` abierto ("A file needs to be open in the editor") y no se pudo leer el diseño que falta para la f3 (hijos de Logo Mark ZnFcB y Search Pill h7Y7mK, geometría de Nav Wavy Rule gtefR, sección Footer de ogQAa). Detalle y cómo desbloquear quedaron registrados en la bitácora de `progress/current.md` de esta sesión (resumen conservado en la sección "Bloqueo pendiente" de current.md). Se desbloquea reabriendo `my-blog.ui.lib.pen` en el editor Pencil conectado y rehaciendo la exploración antes de relanzar su implementer.
- **Cierre:** feature 4 → `done` en feature_list.json. Stack local de Supabase queda **arriba** (la feature 5 lo necesita). Próximo: feature 5 (`data_access_layer`) o desbloquear la 3.

---

## 2026-06-11 — Feature 5: data_access_layer — DONE
- **Agentes:** leader → implementer → reviewer (APPROVED).
- **Qué se hizo:** capa de acceso a datos completa. Clientes @supabase/ssr en `src/lib/supabase/`: `config.ts` (URL + publishable key con fallbacks deterministas del stack local, consistentes con `.env.example`), `server.ts` (`createServerClient` + cookies de `next/headers`, exporta `TypedSupabaseClient`), `client.ts` (`createBrowserClient`) y `middleware.ts` (`updateSession` con patrón oficial `getAll`/`setAll` + `getUser()`, sin protección de rutas — scope de la f8); `src/middleware.ts` con matcher que excluye estáticos. 8 queries tipadas en `src/lib/queries/` (un archivo por query + `post-summary.ts` con el select compartido): `getFeedPosts`, `getFeaturedPosts`, `getPostBySlug`, `getAuthorByUsername`, `getAuthorPosts`, `getTopics`, `getTopicWithPosts`, `searchPosts` (ilike case-insensitive con sanitización de la gramática `or()` de PostgREST). Cliente inyectado por parámetro (testeable sin mocks); tipos derivados exportados vía `Awaited<ReturnType<…>>`; `null` para "no encontrado" (encaja con `notFound()`). Hallazgo clave: hint `profiles!posts_author_id_fkey` en los embeds de autor (ambigüedad m2m vía claps/bookmarks). `int-test-helpers.ts` ahora reusa `config.ts`.
- **Verificación:** 8 tests de integración por query + `middleware.int.test.ts` (rutas públicas sin sesión pasan limpias; sesión vigente no se cierra; access token caducado se refresca de verdad), todos sin mocks contra el seed local. `pnpm db:reset` verde; `pnpm test:int` 12 files / 47 tests verdes; `./init.sh` verde (lint, typecheck, 26 tests unit, cero hex); reviewer re-ejecutó todo y además pasó `./init.sh --full` (build de producción + E2E con el middleware activo). Grep: cero imports de supabase fuera de `src/lib/supabase/`. Fidelidad visual N/A (feature de datos).
- **Informes:** `progress/impl_data_access_layer.md` (implementer) y `progress/review_data_access_layer.md` (reviewer, veredicto APPROVED; 2 observaciones no bloqueantes: tipo derivado no exportado en `getAuthorPosts` y suma de claps en memoria en `getFeaturedPosts`, documentada).
- **Cierre:** feature 5 → `done` en feature_list.json. Stack local de Supabase queda **arriba**. La feature 3 (`top_nav_footer_layout`) sigue `blocked` (MCP pencil sin el `.pen` abierto; ver sección "Bloqueo pendiente" en `progress/current.md`). Próximo: desbloquear la 3 o feature 6 (`home_feed`).
