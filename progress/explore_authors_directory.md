# Explore — Authors Directory (feature 15: authors_directory)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/J27HlC.jpeg` son la fuente de verdad.

## Frame Authors Directory — `J27HlC` (1440, vertical, surface-primary)

Nav (Authors activo — gratis por ruta `/authors`) → Header → Grid → CTA →
Footer global.

### Authors Header — gap 14, centrado, padding [52,120,40,120]

- Kicker "THE PEOPLE" Geist 12/500 letterSpacing 1.5 muted.
- Título "Authors" Playfair 54/700.
- Descripción del diseño (copy estático): "The writers behind the stories
  — people who notice things slowly and write them down carefully." Inter
  16 lh 1.6 centrada w520.
- **Stats** (gap 10, Geist 13/500, dot 3×3): el diseño trae "38 writers ·
  writing from 12 countries". Sin datos de países → **Decisión:** reales:
  "N writers · N stories" (profiles totales y posts published totales).

### Authors Grid — vertical gap 40, padding [24,120,64,120]

Filas de 3 **Author Cards** (gap 40), cada una: `$surface-card`+grain,
radius-xl, `--shadow-featured`, padding [32,28], gap 10, centrada:

- Avatar 76 ellipse, stroke crayon 1.5.
- Nombre Playfair 22/700.
- Tagline = `bio` Inter 13 lh 1.5 centrada (line-clamp 2 si es larga).
- Stats Geist 12 muted: el diseño trae "24 stories · 1.8k followers" →
  **Decisión:** reales y consistentes con el perfil (f12):
  "N stories · N claps".
- Follow secondary 95×42 **disabled honesto**.
- **La card entera → link a `/author/[username]`** (acceptance), stretched
  link con el Follow disabled encima por z-index (patrón f14).

Listar TODOS los profiles del seed (y los e2e que existan — es la DB
real; no filtres por seed). **Orden:** stories desc, desempate alfabético.

### Writers CTA — padding [0,120,72,120]

Card `$accent-secondary`+grain, stroke crayon 1.5 + sombra crayon (2,3),
radius-xl, padding [44,64], gap 14:
- "Writing looks good on you" Playfair 30/700.
- "Join 38 writers telling slow stories to 18,000 readers." Inter 15 —
  copy de marketing ESTÁTICO del diseño (precedente trust line f6).
- "Become a writer" primary 166×42 → `/signup` (padding-top 8).

## Datos

- Query nueva patrón f5 (+ int test): autores con conteo de posts
  published (y claps recibidos) — o composición/reutilización justificada
  de `get-author-stats` (f12). Sin N+1.

## Tests / E2E

- RTL: header (stats reales), card (link, Follow disabled, stats),
  grid, CTA.
- E2E `e2e/authors.spec.ts` (barato, navegación): nav Authors → /authors
  con ≥6 cards → click en una card → /author/[username]. Asserts robustos
  (≥, no igualdad; hay usuarios e2e en la DB).

## Protocolo de fidelidad visual

1. Implementer: compara contra `J27HlC.jpeg` (desviaciones aceptadas:
   stats reales en header y cards; Follow disabled) →
   `progress/impl_authors_directory.md`.
2. Reviewer: captura `/authors` full-page 1440 (`review-f15-authors.png`)
   y compara. `./init.sh` y `--full` verdes.
3. Leader: comparación final vía pencil contra J27HlC.
