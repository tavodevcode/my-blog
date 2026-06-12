# Review — feature 15 (authors_directory)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Sin MCP pencil en esta sesión: fidelidad visual
> contra `progress/design-refs/J27HlC.jpeg`; la comparación final vía
> pencil queda para el leader (protocolo del explore).

## Checkpoints

- C1: [x] — 4 archivos base, 4 docs, `.husky/pre-commit` presentes; `./init.sh` exit 0.
- C2: [x] — solo la f15 en `in_progress` (init.sh: "23 features, 1 in_progress"); `progress/current.md` describe la sesión activa de la f15.
- C3: [x] — capas respetadas: query en `src/lib/queries/get-authors-directory.ts` (recibe `TypedSupabaseClient`), card pura en `src/components/ui/author-directory-card.tsx` (props, sin fetching, Server Component), página de composición en `src/app/(main)/authors/page.tsx`. Cero hex fuera de globals.css (grep + gate de init.sh). Cero `@supabase/supabase-js` en componentes/app. Sin migraciones nuevas (no aplica RLS nueva). Sin `console.log` ni TODOs. Único lockfile `pnpm-lock.yaml`. `ejemplo-harness-subagentes-main/` y `my-blog.ui.lib.pen` intactos (git status limpio sobre ambos).
- C4: [x] — tests colocados: `author-directory-card.test.tsx` (7), `authors/page.test.tsx` (7), `get-authors-directory.int.test.ts` (5). Lint/typecheck limpios. E2E `e2e/authors.spec.ts` 2/2 en desktop-1440 (mobile skip documentado → f22). Veredicto visual abajo.
- C5: [x] — sin residuos sin trackear (solo los archivos de la f15 y `progress/`); `history.md` con la entrada de la última sesión cerrada (f14); f15 sigue `in_progress` (el implementer NO marcó done — correcto).

## Verificación ejecutada por el reviewer

- `./init.sh` → **verde** (lint, typecheck, 327 unit / 64 files).
- **Incidencia ambiental (no es de la f15):** el primer `./init.sh --full`
  falló en `get-feed-posts.int.test.ts` (f5) porque durante el run apareció
  un post manual `hola` (autor `tavodevcode`, publicado 23:45:18 local desde
  un `pnpm dev` interactivo en ttys010 arrancado 23:42:36 — ajeno a la
  sesión del implementer) que desplazó al seed del primer puesto del feed.
  Resolución por protocolo de `docs/verification.md`: `pnpm db:reset`
  (estado determinista) y re-run.
- `./init.sh --full` tras el reset → **verde completo**: int 21 files /
  88 tests, build de producción OK, suite E2E **34 passed / 14 skipped /
  0 failed** (incluye `authors.spec.ts` 2/2 desktop, 2 skip mobile).
- `pnpm test:int` **tras los E2E, SIN reset** → **88/88 verdes** (asserts
  robustos a las mutaciones de los E2E confirmados).
- Dev servers matados al cerrar (puerto 3000 libre verificado).

## Cotejo de datos por psql (criterios 1 y 3)

Post-E2E (DB real con usuarios e2e), psql vs página renderizada:

- Header: psql `profiles`=9, `posts published`=22 → página muestra
  **"9 writers · 22 stories"**. Exacto.
- Cards (stories published / claps sobre published):
  - Juno Kade: psql 4/20 → card "4 stories · 20 claps". Exacto.
  - Maya Linde: psql 5/19 → card "5 stories · 19 claps". Exacto.
  - Sara Lowe: psql 2/3 → card "2 stories · 3 claps". Exacto.
- Orden: psql `ORDER BY stories DESC, name` → Maya(5), Elías(4),
  Iris(4), Juno(4), Tomás(3), Sara(2), E2E Clapper/Reset/Tester(0,
  alfabético). La página renderiza las 9 cards **en ese orden exacto**
  (extraído del DOM con browser real). Lista TODOS los profiles,
  incluidos los de e2e con 0 stories y avatar null (placeholder).
- Consistencia con el perfil (f12) demostrada además por el int test
  (claps/stories idénticos a `getAuthorStats`).

## Navegación en browser real (criterio 2)

- Click con `mouse.click` sobre el **cuerpo** de la card de Juno Kade
  (párrafo de bio, no el texto del link) → navega a `/author/junokade`
  con h1 "Juno Kade": el stretched link cubre la card entera.
- Click sobre las coordenadas del **Follow disabled** (en viewport) →
  la URL permanece en `/authors`: el z-10 no roba la navegación y el
  disabled es honesto (`toBeDisabled` también en el E2E).
- Nav "Authors" del header → `/authors` (E2E, scoped a `navigation Main`).

## Fidelidad visual (vs `progress/design-refs/J27HlC.jpeg`)

**APROBADA** (pendiente solo de la pasada final del leader vía pencil)

- Frame comparado: Authors Directory (`J27HlC`) a 1440. Captura del
  reviewer: `progress/design-refs/review-f15-authors.png` (full page)
  + viewports de detalle (header/grid y CTA/footer).
- Coincide: nav con Authors activo (squiggle), header centrado (kicker
  THE PEOPLE / "Authors" Playfair / descripción 2 líneas centrada w520 /
  stats con dot), grid 3-col gap 40 de cards surface-card con sombra,
  avatar circular con stroke crayon, nombre Playfair, bio centrada
  clamp-2, stats muted, Follow secondary crayon 95×42, CTA
  accent-secondary con stroke+sombra crayon, "Writing looks good on you"
  Playfair, copy estático y "Become a writer" primary → /signup, footer.
- Desviaciones: solo las YA aceptadas por el leader en
  `progress/explore_authors_directory.md` — stats reales en header
  ("9 writers · 22 stories" vs "38 writers · writing from 12 countries")
  y en cards ("N stories · N claps" vs followers fake), Follow disabled,
  más filas que el frame (profiles e2e, instrucción de no filtrar),
  nav en estado logged-out en la captura (sesión anónima del reviewer;
  el estado del nav es de la f3, ya aprobada).
- Ninguna desviación de layout, color o tipografía no aceptada.

## Cambios requeridos

Ninguno.
