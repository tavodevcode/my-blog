# Impl — Feature 15: authors_directory (/authors, frame J27HlC)

> Implementer, 2026-06-11. Fuente de verdad: `progress/explore_authors_directory.md`
> + `progress/design-refs/J27HlC.jpeg` (sin MCP pencil en esta sesión).

## Archivos nuevos

- `src/lib/queries/get-authors-directory.ts` — `getAuthorsDirectory`:
  TODOS los profiles con stats reales. Dos queries en batch (sin N+1):
  profiles con embed `posts!posts_author_id_fkey(count)` filtrado a
  `status=published` (patrón searchAuthors, f14) + claps con embed
  `posts!inner` filtrado a published, agregados por autor en JS.
  Orden: stories desc, desempate alfabético por nombre (localeCompare).
- `src/lib/queries/get-authors-directory.int.test.ts` — 5 tests contra el
  stack local real: lista los 6 del seed (≥), stories = published sin
  drafts (esperado con query independiente, robusto a E2E), claps
  coincide con `getAuthorStats` (mismos números que el perfil f12),
  orden verificado par a par, campos de la card (bio/avatar).
- `src/components/ui/author-directory-card.tsx` — Author Card de J27HlC:
  surface-card + grain, radius-xl, shadow-featured, padding [32,28]
  (`px-7 py-8`), gap 10, centrada. Avatar 76 stroke crayon 1.5 (o
  placeholder decorativo si null), nombre Playfair 22/700 con stretched
  link a `/author/[username]`, bio Inter 13 lh 1.5 `line-clamp-2`, stats
  Geist 12 muted "N stories · N claps" reales, Follow secondary 95×42
  (`h-[42px] w-[95px]`) **disabled honesto** con `title` y `z-10` encima
  del stretched link (patrón f14: no roba la navegación de la card).
- `src/components/ui/author-directory-card.test.tsx` — 7 tests RTL:
  stretched link, line-clamp, bio null, stats con plural/singular,
  Follow disabled+z-10, avatar null.
- `src/app/(main)/authors/page.tsx` — Server Component, composición pura:
  - Header centrado (gap 14, pt-52/pb-40): kicker "THE PEOPLE" (Geist
    12/500 ls 1.5), "Authors" Playfair 54/700, descripción estática del
    diseño (Inter 16 lh 1.6 w520), stats reales "N writers · N stories"
    con dot 3×3 (sin queries extra: length + suma de stories).
  - Grid `grid-cols-3 gap-10` (px-120, pt-24/pb-64) de Author Cards.
  - Writers CTA (px-120, pb-72): card accent-secondary + grain, stroke
    crayon 1.5 + shadow-crayon, radius-xl, padding [44,64]: "Writing
    looks good on you" Playfair 30/700, copy estático "Join 38 writers
    telling slow stories to 18,000 readers." (precedente trust line f6),
    "Become a writer" primary 166×42 → `/signup`.
  - `generateMetadata` (title + description).
- `src/app/(main)/authors/page.test.tsx` — 7 tests RTL (patrón Topic
  Page: mock de createClient + query): header con stats calculados del
  mock, orden del grid, links de cards con stats, Follows disabled, CTA
  con copy y href, grid vacío sin romper, metadata.
- `e2e/authors.spec.ts` — nav Authors (scoped a `navigation Main`, el
  footer también tiene un link Authors) → `/authors` con h1, stats del
  header (regex completo `^\d+ writers\d+ stor(y|ies)$` para no chocar
  con el copy del CTA), grid ≥6 cards (DB real con usuarios e2e: nada de
  igualdades), Follow disabled, click en la card de Juno Kade (no se
  muta en otros E2E) → `/author/junokade`; segundo test: Writers CTA →
  /signup. Skip en mobile-390 (responsive llega en la f22, frame xUDZJ).

## Decisiones

- **Query nueva** en vez de N llamadas a `getAuthorStats`: el perfil (f12)
  necesita stats de UN autor; el directorio las necesita de todos. Reusar
  getAuthorStats habría sido N+1 (2 queries por autor). La consistencia
  con f12 queda demostrada por el int test (claps/stories idénticos).
- Stats del header sin queries adicionales: writers = profiles listados,
  stories = Σ stories por autor (= total published).
- Follow 95×42 con `h/w` fijos (Button no define w/h: cero conflicto de
  clases); el contenido queda centrado por el inline-flex del Button.
- `generateMetadata` síncrono (nada que await-ear; lo pedía el alcance).

## Verificación

- `./init.sh` → **verde** (lint, typecheck, 327 unit en 64 archivos).
- Int test nuevo: 5/5 verdes. `pnpm test:int`: **21 files / 88 tests
  verdes**.
- `e2e/authors.spec.ts`: 2/2 verdes en desktop-1440 (2 skip mobile).
- Suite E2E completa: **34 passed, 14 skipped, 0 failed**.
- `pnpm test:int` **de nuevo tras los E2E, SIN reset**: 88/88 verdes
  (asserts robustos a las mutaciones de write/engagement/signup).
- Dev servers matados al terminar (puerto 3000 abajo verificado).

## Fidelidad visual (vs `progress/design-refs/J27HlC.jpeg`)

Capturas a 1440 (Playwright headless, fullPage y secciones):

- `progress/design-refs/impl-f15-authors-1440.png` (full page)
- `progress/design-refs/impl-f15-authors-top.png` (header + grid)
- `progress/design-refs/impl-f15-authors-cta.png` (CTA + footer)

Coincide: nav con Authors activo (squiggle), header centrado (kicker /
Playfair 54 / descripción 2 líneas w520 / stats con dot), grid 3-col
gap 40 de cards surface-card+grain con sombra featured (avatar circular
crayon, nombre Playfair, bio centrada 2 líneas, stats muted, Follow
secondary crayon), CTA accent-secondary+grain con stroke y sombra crayon,
título Playfair 30, copy y botón primary, footer global.

Desviaciones aceptadas (registradas en el explore del leader):
- Stats reales en header ("70 writers · 41 stories" en local: la DB
  acumula profiles de usuarios e2e/int; el diseño trae "38 writers ·
  writing from 12 countries" y no hay datos de países) y en cards
  ("N stories · N claps" vs followers fake del diseño).
- Follow disabled honesto (sin backend de follows).
- En local el grid tiene muchas más filas que las 2 del frame (profiles
  de tests acumulados — instrucción explícita: no filtrar al seed).

## Estado

Pendiente de reviewer (no marco `done`). `feature_list.json` sigue en
`in_progress` para la f15.
