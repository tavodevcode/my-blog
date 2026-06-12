# Implementación — Feature 13: topic_page

> Implementer, 2026-06-11. Fuente de verdad de diseño:
> `progress/explore_topic_page.md` + `progress/design-refs/G1iXn.jpeg`
> (sin MCP pencil en esta sesión, por instrucción del leader).

## Archivos nuevos

- `src/app/(main)/topic/[slug]/page.tsx` — ruta /topic/[slug]:
  getTopicWithPosts → null = `notFound()`; compone TopicHeader +
  FeaturedStoryCard + TopicTabs + FeedGrid; `generateMetadata` con
  nombre/descripción del topic. Secciones con los paddings del frame
  (header [52,120,36], featured [20,120,56], grid [36,120,72]).
- `src/app/(main)/topic/[slug]/page.test.tsx` — RTL del Server Component
  (patrón del test de la Home): header/stats, RELATED, featured = más
  claps, grid Trending ordenado y sin duplicar el featured, tabs
  presentacionales, topic vacío sin estados rotos, notFound y metadata.
- `src/components/ui/topic-header.tsx` (+ test) — crest 92 rotate-2 con
  combo crayon (decorativo, aria-hidden), kicker TOPIC, h1 Playfair 54,
  descripción Inter 16 w520, stats reales, Follow topic/Share disabled
  honestos con title, fila RELATED con TagPills-link (omitida si vacía).
- `src/components/ui/topic-tabs.tsx` (+ test) — "Trending" activo +
  Latest/Best of the month muted; presentacionales (patrón f6/f12).
- `src/components/ui/featured-story-card.tsx` (+ test) — **extracción**
  del Featured Card que la f6 dejó inline en la Home (sin duplicar):
  imagen 560×414 + pills + título Playfair 36 + meta + "Read the story".
  El pill del topic es link a /topic/[slug]; el pill "Featured" NO.
- `src/lib/topic-insights.ts` (+ test) — derivaciones puras de la página:
  `countTopicStats` (stories + writers distintos), `selectRelatedTopics`
  (co-ocurrencia vía los topics embebidos en cada post, máx 4, empate
  alfabético), `splitTopicSpotlight` (featured = más claps, trending =
  resto por claps desc, desempate published_at desc).
- `src/lib/topic-crest.ts` (+ test) — crest determinista por hash del
  slug sobre una lista fija de ilustraciones de public/images.
- `e2e/topic.spec.ts` — artículo del seed → click TagPill del header →
  /topic/[slug] con h1 + ≥1 card; /topic/poetry con stats, Follow/Share
  disabled, featured = `esquinas` (20 claps del seed) sin duplicarse en
  el grid; slug inexistente → 404. Asserts relativos (≥) donde otros
  E2E mutan datos.

## Archivos modificados

- `src/components/ui/tag-pill.tsx` (+ test) — gana `href` (variante link,
  mismo patrón de extensión que el `href` del Button): renderiza `<Link>`
  con las mismas clases y trazo crayon; sin href sigue siendo `<span>`.
- `src/components/ui/post-card.tsx` (+ test) — el pill del topic es link
  hermano elevado con `z-10` sobre el stretched-link del título: click en
  el pill → topic, click en el resto → post. Nunca links anidados.
- `src/components/ui/post-article.tsx` (+ test) — pill del header y pills
  del foot → links a /topic/[slug].
- `src/app/(main)/page.tsx` (+ test) — la Home usa el FeaturedStoryCard
  extraído (solo conserva la section wrapper); test añade que el pill del
  topic enlaza y el pill Featured no.
- `src/app/(main)/post/[slug]/page.tsx` — "Browse all essays" deja
  `/#latest` y navega al topic real del post: `Browse all {topic en
  minúscula}` → `/topic/[slug]`; sin topic, fallback honesto
  "Browse all stories" → `/#latest`.
- `src/lib/queries/get-topic-with-posts.ts` (+ int test) — cada post del
  topic viaja con `clapTotal` (suma en memoria, patrón getFeaturedPosts);
  el orden published_at desc del shape original no cambia (el post page
  lo sigue consumiendo igual). Int test nuevo con los claps exactos de
  poetry del seed (esquinas=20, resto 0; poetry no se muta en otros E2E).
- `e2e/article.spec.ts` — assert de "Browse all" actualizado al topic
  real (regex nature|essays: el orden del embed de PostgREST no está
  garantizado). No se debilitó: ahora exige href `/topic/...`.

## Decisiones

- **Stats y related sin query nueva (composición justificada):**
  getTopicWithPosts ya carga TODOS los posts published del topic con
  autor, topics embebidos y ahora clapTotal. Stats (stories/writers),
  RELATED (co-ocurrencia) y el orden Trending son derivaciones puras en
  memoria (`lib/topic-insights.ts`, unit-testeadas) — cero round-trips
  extra; la única ampliación de DB (claps) sí va en la query y su int test.
- **Stats reales** "N stories · N writers" (no hay follows en el esquema;
  nada de followers fake). Singular/plural correcto (1 story / 1 writer).
- **Crest determinista** por hash del slug (la tabla topics no tiene
  imagen); `aria-hidden`, mismo topic = misma ilustración siempre.
- **Follow topic / Share** deshabilitados honestos con `title` (patrón
  Follow/Message de la f12).
- **Trending honesto:** el tab activo dice Trending y el grid ordena por
  claps desc (desempate published_at desc), excluyendo el featured para
  no duplicarlo. Load more: "Show more stories" (FeedGrid de la f6
  reutilizado tal cual: 6 visibles + expand, oculto si no hay más).
- **Topic sin posts:** header con ceros, sin featured ni sección de grid
  (sin estados rotos). Tabs solo se muestran con grid.

## Verificación

- `./init.sh` → **verde** ([OK] Entorno listo; 56 files / 284 unit tests).
- `pnpm test:int` → **verde** (17 files / 67 tests), Supabase local arriba.
- `pnpm e2e` (suite completa, desktop-1440 + mobile-390) → **verde**
  (28 passed, 8 skipped — los skips son los responsive ya documentados
  de f21/f22). Incluye topic.spec.ts nuevo y los specs previos
  (article/author/home/auth/write/engagement/reset) sin regresión: el
  pill-link no roba el click de las cards (z-10 solo sobre el pill).
- `pnpm test:int` **tras** los E2E, **sin** db reset → **verde** (los
  asserts nuevos de claps usan poetry, que ningún E2E muta).
- Dev server levantado y matado al final (puerto 3000 libre).

## Fidelidad visual (vs G1iXn.jpeg)

Captura full-page 1440 de `/topic/poetry` (playwright screenshot)
comparada contra `progress/design-refs/G1iXn.jpeg`:

- ✅ Nav con Topics activo (squiggle) — gratis por ruta /topic/*.
- ✅ Header centrado: crest 92 rotado con stroke+sombra crayon, kicker
  TOPIC (Geist 12 tracking), h1 Playfair 54, descripción centrada w520,
  stats con dots, Follow topic primary + Share secondary, fila RELATED
  con pills.
- ✅ Featured card idéntico al patrón de la Home: imagen 560×414
  izquierda, pills Featured (accent-primary) + topic, título Playfair,
  excerpt, meta avatar 32, "Read the story" secondary.
- ✅ Tabs: Trending activo con underline accent; Latest / Best of the
  month muted + rule.
- ✅ Grid 3-col gap 40/48 de PostCards; footer global.
- Desviaciones aceptadas (registradas en el explore): stats sin
  followers (no hay tabla follows); crest = ilustración determinista (la
  DB no tiene imagen de topic); Follow topic/Share disabled honestos;
  copy del load more "Show more stories" (genérico; no aparece en poetry
  porque hay ≤6 cards); RELATED del seed (Craft/Essays) en vez de los
  textos demo del frame.
- También verificado sin regresión: Home (featured extraído renderiza
  idéntico) y artículo (pills → topic, Browse all → topic real).

## Estado

Pendiente de veredicto del reviewer (no marco `done` yo mismo).
