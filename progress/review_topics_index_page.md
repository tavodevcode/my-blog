# Review — feature 34 `topics_index_page`

**Veredicto:** APPROVED

Gate de aprobación de la última feature del lote 32–34. Sin frame Pencil para un
índice de topics: se evalúa consistencia con el sistema (patrón de `/authors`),
no fidelidad pixel-perfect.

## Acceptance criteria

- **AC1 — /topics responde 200 y lista los topics del seed con enlaces válidos a
  /topic/[slug]:** [x]
  - `src/app/(main)/topics/page.tsx` (Server Component) existe, llama
    `getTopicsDirectory` y renderiza un grid de `TopicDirectoryCard`.
  - E2E `topics.spec.ts`: nav Topics → `/topics` (200, no 404) → card Essays →
    `/topic/essays` con h1 "Essays". `≥8` cards (seed). PASA en desktop y mobile.
- **AC2 — El link 'Topics' del nav ya no da 404 y queda activo en /topics y en
  /topic/[slug]:** [x]
  - `NAV_ITEMS` (TopNav y MobileNav) ya definían
    `{ href: '/topics', sectionPrefix: '/topic/' }`; `isActive` activa por match
    exacto (`/topics`) y por prefijo (`/topic/[slug]`). Lógica correcta en ambos.
  - E2E verifica `aria-current="page"` en `/topics` y en `/topic/essays`.
- **AC3 — Consistente con el sistema (cero hex fuera de globals.css); /topics en
  sitemap.xml:** [x]
  - Header replica `/authors` (J27HlC): kicker `THE THREADS`, h1 Playfair 54,
    descripción w520 centrada, línea de stats reales `N topics · N stories`
    (oculta a <768px, igual que /authors). Grid `grid-cols-3 gap-10`
    (`max-md:grid-cols-1`). Card: `surface-card` + `paper-grain`, `rounded-xl`,
    `shadow-featured`, `TagPill` como badge, microinteracciones f26.
  - Cero hex en los archivos nuevos (grep manual + `./init.sh` verde).
  - `sitemap.ts`: `/topics` añadido a `staticRoutes` (priority 0.6, weekly).
    E2E confirma que `/sitemap.xml` contiene `/topics`.
- **AC4 — Tests RTL de la página + E2E; ./init.sh --full verde:** [x]
  - RTL page (`page.test.tsx`, 5 casos), RTL card (`topic-directory-card.test.tsx`,
    9 casos), RTL loading (`loading.test.tsx`), int test query
    (`get-topics-directory.int.test.ts`, 5 casos), E2E (`topics.spec.ts`, 3 tests).
  - `./init.sh` verde; int + E2E reproducidos verdes (ver comandos abajo).

## Checkpoints (C1–C5)

- C1: [x]  `./init.sh` exit 0; arnés y docs presentes.
- C2: [x]  Una sola feature `in_progress` (la 34) antes del cierre.
- C3: [x]  4 capas respetadas: query en `lib/queries`, card pura en
  `components/ui`, page compone en `app/`. Sin import directo de supabase-js en
  componentes. Cero hex fuera de globals.css. Sin console.log/TODOs sueltos.
- C4: [x]  Tests colocados, lint+typecheck limpios, E2E presente, `--full`
  (int + E2E topics) verde. 644 unit tests (+16 sobre 628).
- C5: [x]  Sin archivos sospechosos sueltos. Estado reflejado correctamente.

## Verificación arquitectónica

- **Query (capa lib):** `getTopicsDirectory` usa el patrón de conteo embebido m2m
  `topics.select('id, name, slug, description, posts(count)').eq('posts.status',
  'published')`, idéntico al validado `getTopTopics` (y `getAuthorsDirectory`).
  **Una sola query, sin N+1.** Tipada vía `TypedSupabaseClient` (typecheck verde
  lo garantiza). A diferencia de `getTopTopics`, NO filtra topics con 0 posts
  (correcto: el índice muestra todos). Orden determinista: stories desc +
  desempate alfabético. Int test calcula los conteos esperados con query
  independiente (`post_topics!inner`) — no compara contra igualdades frágiles del
  seed.
- **Card (capa ui):** componente puro, sin fetching. `TransitionLink` (no
  `next/link` crudo) con stretched link `after:absolute after:inset-0`. `TagPill`
  reusado como badge (sin href, evita anidar enlaces). Chevron decorativo
  `aria-hidden`. Descripción `line-clamp-2`, omitida si null/vacía.
- **Page (capa app):** Server Component, solo compone; stats derivadas en JS sin
  queries extra. `generateMetadata` con title/description propios.
- **Loading:** skeleton con geometría real de la topic card (no reusa
  `PostCardSkeleton`, que mentiría con un cover inexistente); `role=status` +
  `aria-busy`, grid idéntico a la page (sin CLS).
- **Cero deps nuevas.** neostandard/TS estricto (lint + typecheck verdes).

## Fidelidad visual

**N/A — sin frame Pencil.** La feature lo declara explícitamente: no existe un
frame de índice de topics. En lugar de inventar uno, replica el patrón ya
validado de `/authors` (J27HlC) — misma estructura de header, mismo lenguaje de
card (surface-card + grain + radius-xl + shadow-featured + grid 3-col), tokens
oficiales, cero hex nuevo. Decisión correcta y documentada. No aplica el
protocolo de screenshots Pencil vs preview (no hay referencia que comparar).

## Comandos ejecutados (reviewer)

- `./init.sh` → **verde**: cero hex, lint, typecheck, 644 unit tests (122 files).
- `pnpm db:reset` → estado determinista desde migrations + seed.
- `pnpm test:int get-topics-directory` → **5/5 verde**.
- `pnpm exec playwright test e2e/topics.spec.ts --workers=2` → **5 passed +
  1 skipped** (el skip es el estado activo mobile-only, intencional), en
  desktop-1440 y mobile-390.

## Nota sobre el flaky preexistente

El implementer reporta que el único fallo en `--full` es `a11y-seo.spec.ts:21`
("tras navegar por un Link, el foco queda en el <h1>"). **Confirmado:**

- (a) **NO es regresión de f34.** El `git diff HEAD` de esta feature toca solo
  `topics/*`, `topic-directory-card.*`, `get-topics-directory.*` y `sitemap.ts`.
  No toca el transition-router-provider, el layout (main), ni la lógica de
  handoff de foco (rAF + View Transition). El test navega `/` → `/authors` y
  **jamás toca `/topics`**. Pertenece a la feature 28.
- (b) **`e2e/topics.spec.ts` pasa** (5/5 reproducido por el reviewer).
- Reproducido en aislamiento `a11y-seo.spec.ts:21 --repeat-each=3`: **2 passed,
  1 failed** sin tocar nada de f34 → es el flaky conocido (race rAF + View
  Transition al enfocar el h1). **No bloquea esta feature.** Queda como deuda de
  la f28, ajena a este cierre.

## Cambios requeridos

Ninguno.
