# Explore — Búsqueda (feature 14: search)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 6) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/LA8cn.jpeg` (resultados) y
> `FKUgJ.jpeg` (empty) son la fuente de verdad.

## Layout común — ruta `/search?q=` (route group `(main)`)

Nav (sin link activo) → Search Head → Search Body → Footer global.

### Search Head — vertical, gap 14, padding [48,120,36,120]

- **Big Search Field** 560×52: fill blanco, radius-full, padding [0,22],
  gap 12, crayon outline absoluto (MISMO path del Search Pill, viewBox
  `0 0 320 44`, stroke 1.4, estirado a 560×52, preserveAspectRatio none):
  icono `search` 18 `$text-secondary` + input Inter 16/500 `$text-primary`
  (valor = q) + botón clear `x` 16 muted (limpia el input). Form GET a
  `/search` (Server Component lee searchParams; el input es la búsqueda
  real, submit con Enter).
- **Result Count** Geist 13 muted: con resultados → "N stories · N authors
  · N topics match “{q}”" (solo las partes con resultados >0; singular/
  plural correctos); sin resultados → "Nothing matches “{q}” — yet";
  sin query → copy invitando a buscar (decide algo sobrio).

### Search Body con resultados (LA8cn) — vertical, gap 36, padding [16,120,72,120]

1. "STORIES" Geist 12/500 ls1 muted + grid 3-col gap 40 de PostCards
   (todos los matches de `searchPosts`; si >6 usa el patrón expand f6 o
   muestra todos — decide y documenta).
2. "AUTHORS" + **Author Result card** 560 (por autor que matchee por
   nombre/username, ilike): surface-card+grain, radius-xl,
   `--shadow-featured`, padding [16,20], gap 14: avatar 48 ellipse stroke
   crayon 1.5 + nombre Playfair 18/700 + tagline Geist 12 muted REAL
   ("Wrote N stories" con N published) + Follow secondary 95×42
   **disabled honesto**. La card entera → link a `/author/[username]`
   (stretched; el Follow disabled queda encima por z-index).
3. "TOPICS" + TagPills de topics que matcheen (nombre, ilike) → links a
   `/topic/[slug]`.
4. Secciones sin resultados se omiten (sin labels huérfanos).

### Empty State (FKUgJ) — cuando 0 resultados en TODO

Bloque centrado (gap 18, padding [24,0,40,0]):
- Ilustración 300×280, rotación 1.5° CCW (= CSS `rotate(-1.5deg)`),
  imagen `public/images/generated-1781143267902.png` (verificada), stroke
  crayon 1.5 + sombra crayon, radius-xl, aria-hidden.
- "We looked everywhere" Playfair 30/700.
- "No stories about that yet. Try different words — or be the first to
  write it." Inter 15 lh 1.6 centrado w440 `$text-secondary`.
- "TRY" Geist 12/500 ls1 + 3 TagPills de sugerencia = topics REALES
  (p. ej. los 3 con más posts) → links a sus topic pages.
- Actions (gap 14, padding-top 6): "Write it yourself" primary 170×42 →
  `/write` + "Browse topics" secondary 153×42 → `/topics` (consistente
  con el link Topics del nav de la f3; la ruta no existe en el backlog —
  gap conocido y documentado, NO lo resuelvas aquí).

## Queries

- `searchPosts` (f5) ya es ilike título/excerpt con int test — REUTILIZA;
  extiende su int test solo si falta el caso case-insensitive explícito
  (el acceptance lo pide).
- Nuevas patrón f5 (+ int test cada una): `searchAuthors` (ilike
  name/username) y `searchTopics` (ilike name). Sanitiza la gramática
  `or()` de PostgREST como hace searchPosts (lee su implementación).

## Nav

- El icono/search pill del nav ya enlaza a `/search` (f3) — verifica que
  el acceptance "el icono search del nav lleva a la búsqueda" se cumple
  (sin sesión y con sesión).

## Tests / E2E

- RTL: head (input con label accesible, clear), secciones condicionales,
  empty state (sugerencias reales, acciones), count singular/plural.
- E2E `e2e/search.spec.ts`: desde el nav → /search; buscar un término del
  seed (p. ej. parte de un título conocido case-INsensitive: usa
  mayúsculas para probarlo) → ve ≥1 PostCard; buscar un término imposible
  ("porcupines in love") → ve el empty state ("We looked everywhere") y
  las sugerencias. Asserts robustos a posts e2e.

## Protocolo de fidelidad visual

1. Implementer: compara ambos estados contra LA8cn.jpeg / FKUgJ.jpeg
   (desviaciones aceptadas: Follow disabled; counts reales; secciones
   omitidas sin resultados) → `progress/impl_search.md`.
2. Reviewer: capturas `review-f14-results.png` y `review-f14-empty.png`
   (full-page 1440) y compara. `./init.sh` y `--full` verdes.
3. Leader: comparación final vía pencil contra LA8cn y FKUgJ.
