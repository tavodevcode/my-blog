# Implementación — Feature 14: search

> Implementer, 2026-06-11. Fuente de verdad: `progress/explore_search.md` +
> `progress/design-refs/LA8cn.jpeg` (resultados) y `FKUgJ.jpeg` (empty).
> Sin MCP pencil en esta sesión (verificación pencil final = leader).

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/app/(main)/search/page.tsx` (+ `page.test.tsx`) | Server Component `/search?q=`: Search Head (SearchField + Result Count) + Body STORIES/AUTHORS/TOPICS u empty state; `generateMetadata` |
| `src/components/ui/search-field.tsx` (+ test) | Big Search Field 560×52 (client island): form GET nativo a `/search`, input `q` con `aria-label`, clear que vacía y devuelve foco |
| `src/components/ui/author-result-card.tsx` (+ test) | Author Result 560: avatar 48 crayon, nombre Playfair 18/700 stretched-link a `/author/[username]`, "Wrote N stories" real, Follow secondary disabled honesto con z-10 encima |
| `src/components/ui/search-empty-state.tsx` (+ test) | Empty FKUgJ: ilustración 300×280 `-rotate-[1.5deg]` crayon (`generated-1781143267902.png`, aria-hidden), "We looked everywhere" Playfair 30/700, texto w440, TRY + 3 TagPills reales, acciones `/write` y `/topics` |
| `src/lib/queries/search-authors.ts` (+ `.int.test.ts`) | ilike name/username + `stories` real (embed `posts!posts_author_id_fkey(count)` filtrado a published), orden alfabético |
| `src/lib/queries/search-topics.ts` (+ `.int.test.ts`) | ilike name, orden alfabético |
| `src/lib/queries/get-top-topics.ts` (+ `.int.test.ts`) | 3 topics con más posts published (sugerencias TRY del empty); desempate alfabético determinista |
| `src/lib/queries/ilike-pattern.ts` (+ test) | `toIlikePattern` compartido (sanitiza la gramática `or()` de PostgREST), extraído de searchPosts |
| `src/lib/search-summary.ts` (+ test) | `searchSummaryLine`: "N stories · N authors · N topics match “q”" (solo partes >0, singular/plural, "matches" si sujeto único singular), "Nothing matches “q” — yet", invitación sin query |
| `e2e/search.spec.ts` | 4 tests desktop (mobile → f22) |

## Archivos modificados

- `src/lib/queries/search-posts.ts` — usa el `toIlikePattern` compartido
  (cero cambios de comportamiento; su int test ya cubría explícitamente el
  caso case-insensitive 'mapas' vs 'MAPAS', no hizo falta extenderlo).
- `src/components/ui/crayon-field-outline.tsx` — prop opcional
  `strokeWidth` (default 1.3); el Big Search Field usa 1.4 según el explore,
  mismo path compartido (convención: el crayon se define una vez).
- `progress/current.md` — bitácora.

## Decisiones de diseño

- **STORIES reutiliza FeedGrid (patrón expand de la f6)**: muestra 6 y
  "Show more stories" expande de 6 en 6. LA8cn enseña una fila de 3; con
  muchos matches el expand evita una página kilométrica sin inventar
  paginación nueva.
- **Form GET nativo** (`action='/search' method='get'`): Enter navega con
  `?q=` y el Server Component lee `searchParams`. El único estado client es
  el input controlado + clear (island en la hoja del árbol).
- **Clear solo con texto**: en ambas referencias el × aparece con texto en
  el campo; sin texto sería decorativo sin efecto.
- **Counts del summary = longitud de los resultados reales** (las queries no
  paginan), con la util pura `searchSummaryLine` para testear la gramática.
- **Sugerencias TRY = getTopTopics(3)** (topics reales con más posts,
  nunca inventados), solo se consulta cuando nada matchea.
- **Follow disabled honesto** (mismo patrón f7/f12) con `title`, elevado
  `z-10` sobre el stretched-link del nombre: click en Follow no navega,
  click en el resto de la card sí.
- **"Browse topics" → `/topics`**: gap conocido (la ruta no existe en el
  backlog), consistente con el link Topics del nav (f3). NO se resolvió aquí.
- **Acceptance "el icono search del nav lleva a la búsqueda"**: el SearchPill
  (f3) ya enlaza a `/search` y se renderiza fuera del condicional de sesión
  en `top-nav.tsx` (idéntico con y sin sesión); E2E lo verifica sin sesión.
- Int tests **robustos sin reset**: los conteos se comparan contra queries
  independientes en el propio test y los asserts de getTopTopics son
  invariantes de orden (los E2E publican posts en Craft y acumulan).

## Verificación

- `./init.sh` → **verde** (`[OK] Entorno listo`; lint, typecheck, 62 files /
  313 unit tests, cero hex fuera de globals.css, feature_list válido).
- `pnpm exec playwright test e2e/search.spec.ts` → **4 passed** (desktop),
  4 skipped (mobile → f22).
- `pnpm run e2e` (suite completa) → **32 passed, 12 skipped** (sin
  regresiones en los specs previos).
- `pnpm test:int` **después** de los e2e y **sin reset** → **20 files /
  83 tests verdes** (incluye search-posts, search-authors, search-topics,
  get-top-topics).
- Dev servers matados al final (`lsof :3000` vacío).

## Fidelidad visual (1440×900, full-page)

Capturas propias: `progress/design-refs/impl-f14-results.png` (con `?q=ri`,
que puebla las tres secciones) e `impl-f14-empty.png`
(`?q=porcupines in love`), comparadas contra `LA8cn.jpeg` / `FKUgJ.jpeg`.

- **Resultados (LA8cn)**: head centrado con big field crayon + count line
  muted; STORIES kicker + grid 3-col de PostCards; AUTHORS card 560 con
  avatar 48 crayon, nombre Playfair, tagline muted y Follow secondary;
  TOPICS pills. Coincide en composición, tipografías y tokens.
  Desviaciones aceptadas (registradas en el explore): Follow disabled,
  counts/textos reales del seed, "Show more stories" bajo el grid cuando
  hay >6 matches, secciones omitidas sin resultados.
- **Empty (FKUgJ)**: ilustración rotada CCW con stroke + sombra crayon,
  título Playfair, texto centrado, fila TRY con 3 pills reales y las dos
  acciones crayon. Coincide; única diferencia: los nombres de los topics
  sugeridos salen de la DB (en mi captura Craft/Essays/Memoir porque los
  e2e acumulan posts en Craft — con `db:reset` serían Essays/Memoir/Poetry).

## Ronda 2 — fix del único cambio requerido del review

> Implementer, 2026-06-11. Review: `progress/review_search.md` §Cambios
> requeridos (carrera entre archivos int en paralelo: get-post-engagement
> aplaude `la-libreria-de-los-martes` mientras get-featured-posts hace una
> doble lectura no atómica del ranking de claps → flaky 1/3).

### Cambio aplicado (preferencia del leader: secuenciar la suite int)

- `vitest.int.config.ts` — `fileParallelism: false` SOLO en la config de
  integración (los unit de `vitest.config.ts` siguen en paralelo), con
  comentario explicando la carrera que elimina. Esto mata esta carrera y
  cualquier futura entre archivos int que muten el seed compartido.
- `src/lib/queries/get-post-engagement.int.test.ts` — corregido el
  comentario falso ("ni e2e ni los otros archivos int mutan este post"):
  ahora dice que los e2e no tocan ese post pero otros archivos int SÍ leen
  los claps de todos los posts, y referencia el `fileParallelism: false`.
- Sin cambios de código de producción ni de asserts: la doble lectura de
  get-featured-posts ya es correcta cuando nadie muta entre medias.

### Por qué secuenciar y no retry

- Duración aceptable: test:int pasó de **1.08s** (paralelo) a **~3.6-3.8s**
  (secuencial) — sobrecoste de ~2.6s, irrelevante frente al gate completo.
- El retry acotado solo parchearía ESTE assert; la secuenciación elimina la
  clase entera de carreras entre archivos int sobre la DB compartida.

### Verificación (criterio del reviewer)

- `./init.sh --full` → **verde** (lint, typecheck, 62 files / 313 unit,
  Supabase arriba, test:int verde, build OK, E2E verdes).
- `pnpm test:int` ×3 seguidas SIN reset, tras los e2e del --full →
  **3/3 verdes** (20 files / 83 tests; 3.60s / 3.84s / 3.69s).
- `./init.sh` → **verde**. Puerto 3000 libre al cerrar.

## Pendiente para el reviewer

- `./init.sh --full` + capturas propias `review-f14-results.png` /
  `review-f14-empty.png` según `progress/explore_search.md` §protocolo.
- No marqué la feature como `done` (espera veredicto del reviewer).
