# Explore — Topic Page (feature 13: topic_page)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/G1iXn.jpeg` son la fuente de verdad.

## Frame Topic Page — `G1iXn` (1440, vertical, surface-primary)

Nav (Topics activo — sale gratis por ruta `/topic/*`) → Topic Header →
Topic Featured → Topic Tabs → Topic Grid → Footer (global del layout).

### Topic Header `maRqd` — vertical, gap 16, centrado, padding [52,120,36,120]

- **Topic Crest**: frame 92×92, radius-xl, rotación -2° (= CSS
  `rotate(2deg)`), imagen, stroke crayon 1.5 + sombra crayon. La tabla
  `topics` NO tiene imagen → **Decisión:** crest decorativo DETERMINISTA:
  elige una ilustración de `public/images/generated-*.png` por hash del
  slug sobre una lista fija (mismo topic = misma imagen siempre);
  `aria-hidden`.
- Kicker "TOPIC" Geist 12/500 letterSpacing 1.5 `$text-muted`.
- Título: nombre del topic, Playfair 54/700.
- Descripción (`topics.description`): Inter 16 lh 1.6 centrada w520.
- **Stats** (gap 10, Geist 13/500, dots): el diseño trae "142 stories ·
  3.2k followers · 38 writers". Sin follows en DB → **Decisión:** reales:
  "N stories · N writers" (posts published del topic y autores distintos).
- **Actions** (gap 14, padding-top 4): "Follow topic" primary 135×42 y
  "Share" secondary 91×42 — **disabled honestos** con title.
- **RELATED** (gap 10, padding-top 10): label Geist 12/500 ls1 muted +
  TagPills de topics RELACIONADOS reales (co-ocurrencia vía post_topics:
  topics que comparten posts con este, máx 4), cada pill → link a su
  `/topic/[slug]`. Si no hay, omitir fila.

### Topic Featured Section `k1LSc` — padding [20,120,56,120]

Mismo patrón de Featured Card de la Home (f6): imagen 560×414 izquierda +
contenido (pills "Featured" accent-primary + topic, título Playfair 36
lh1.18, excerpt Inter 16, meta avatar 32 + fecha, "Read the story"
secondary 154×42 → /post/[slug]). **Featured = el post con más claps DEL
topic** (real). Reutiliza el componente de la f6 si quedó extraíble; si
no, extrae ahora (sin duplicar).

### Topic Tabs `x7HkUC` — padding [0,120]

"Trending" ACTIVO (Geist 14/600 + underline 62w accent) + "Latest" y
"Best of the month" muted + rule. Presentacionales (patrón f6).
**Decisión de honestidad:** como el tab activo dice Trending, el grid se
ordena por claps DESC (trending real; ya hay claps en DB), excluyendo el
featured para no duplicar.

### Topic Grid Section `t7VTow` — padding [36,120,72,120], gap 48

Grid 3-col gap 40/48 de PostCards (6 visibles → "Show more essays"...
copy real: **"Show more stories"** genérico NO — el diseño dice "Show more
essays" porque el topic demo es Essays → usa "Show more stories" o "Show
more {topic}"… **Decisión:** "Show more stories" (genérico, no todos los
topics son essays), patrón expand f6, oculto si no hay más.

## TagPills → links (acceptance: "los Tag Pill de cards y artículos enlazan a su topic")

- **PostCard**: el TagPill pasa a ser link a `/topic/[slug]` POR ENCIMA del
  stretched-link de la card (z-index; sin links anidados — el pill es un
  link hermano elevado). Verifica que el click en el pill NO navega al post.
- **Artículo**: TagPill del header y los del foot → links al topic.
- **Featured cards** (home y topic): pill del topic → link; el pill
  "Featured" NO es link.
- **Article More Stories**: el link "Browse all essays" (f7 lo dejó →
  `/#latest` hasta que existiera esta ruta) ahora apunta a
  `/topic/[slug]` del primer topic del post, con copy "Browse all
  {topic}" o el del diseño — actualiza el test correspondiente.

## Datos / rutas

- Ruta `src/app/(main)/topic/[slug]/page.tsx`: `getTopicWithPosts` (f5;
  lee la firma) → null/desconocido = `notFound()`. Stats y related: query
  nueva patrón f5 (+ int test) o composición justificada.
- `generateMetadata` con el nombre del topic.
- Orden trending: claps desc (suma por post), desempate published_at desc.

## Tests / E2E

- RTL de la página y componentes nuevos; actualiza los RTL del PostCard
  (pill ahora link) y del artículo (Browse all → topic) sin debilitarlos.
- E2E `e2e/topic.spec.ts`: desde un artículo del seed, click en un TagPill
  → `/topic/[slug]` con h1 del topic y ≥1 card; slug inexistente → 404.
  Asserts robustos a posts e2e (≥, no igualdad).

## Protocolo de fidelidad visual

1. Implementer: compara contra `G1iXn.jpeg` (desviaciones aceptadas: stats
   reales sin followers; crest determinista; Follow/Share disabled; copy
   del load more) y registra en `progress/impl_topic_page.md`.
2. Reviewer: captura `/topic/<slug-del-seed>` full-page 1440
   (`review-f13-topic.png`) y compara. `./init.sh` y `--full` verdes.
3. Leader: comparación final vía pencil contra G1iXn.
