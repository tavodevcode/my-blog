# Review — feature 13 (topic_page)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Sin MCP pencil en esta sesión: fidelidad visual
> contra `progress/design-refs/G1iXn.jpeg` + specs de
> `progress/explore_topic_page.md`; la comparación final vía pencil queda
> para el leader. Desviaciones ya aceptadas por el leader (no son hallazgos):
> stats reales sin followers, crest decorativo determinista, Follow
> topic/Share disabled honestos, "Show more stories" genérico, grid por
> claps desc coherente con el tab Trending activo.

## Verificación ejecutada (de primera mano)

1. **`./init.sh` → VERDE.** 56 test files / 284 unit tests, cero hex fuera
   de globals.css, lint y typecheck limpios, feature_list válido
   (1 in_progress).
2. **`./init.sh --full` → VERDE.** Supabase local arriba, tests de
   integración verdes, build de producción OK, suite E2E completa verde
   (incluye `e2e/topic.spec.ts` nuevo y los specs previos de
   home/article/author/auth/write/engagement/reset sin regresión).
3. **`pnpm test:int` re-ejecutado TRAS los E2E, SIN reset → VERDE**
   (17 files / 67 tests). Los asserts exactos de claps usan poetry, que
   ningún E2E muta — re-ejecutabilidad demostrada.
4. **Datos cotejados por psql contra el HTML servido:**
   - Poetry en el seed: 4 posts `published`; `esquinas` = 20 claps, el
     resto 0. El featured de `/topic/poetry` es `esquinas` (CTA
     `/post/esquinas`) y NO se duplica en el grid (1 solo link al post en
     toda la página).
   - Stats: `count(*) = 4 stories`, `count(distinct author_id) = 1 writer`
     → la UI sirve exactamente "4 stories · 1 writer" (singular correcto).
   - RELATED por co-ocurrencia: craft (1) y essays (1) → la UI muestra
     Craft y Essays (empate alfabético), con links que navegan.
5. **404 real por curl:** `/topic/poetry` → 200; `/topic/no-existe-xyz`
   → 404 vía `notFound()`.
6. **Riesgo top (z-index del pill sobre el stretched-link) probado en
   browser real** (chromium 1440×900, clicks de ratón por coordenadas,
   15/15 PASS):
   - Home grid: click en el pill de una PostCard → `/topic/craft`; click
     en el excerpt de la misma card → `/post/...`. Dos links hermanos,
     nunca anidados.
   - Home featured: pill del topic es link; pill "Featured" NO es link
     (es `<span>`).
   - Artículo (`el-rio-recuerda`): pill del header → `/topic/essays`
     (navega); los 2 pills del foot son links y navegan; "Browse all
     essays" → `/topic/essays` (topic real, ya no `/#latest`).
   - `/topic/poetry`: pill RELATED navega; pill del featured card navega;
     pill de una card del grid navega al topic y el resto de la card al
     post (`/post/sobre-el-ritmo`).
7. **Dev servers matados:** puerto 3000 libre verificado con curl fallido.

## Checkpoints

- C1: [x] — arnés completo; `./init.sh` exit 0.
- C2: [x] — solo la f13 `in_progress` (NO marcada done por el implementer);
  features done con tests verdes; `progress/current.md` describe la sesión
  activa.
- C3: [x] — capas respetadas: `topic-header`/`topic-tabs`/
  `featured-story-card` son `components/ui` puros (todo por props, cero
  fetching); derivaciones en `lib/topic-insights.ts` y `lib/topic-crest.ts`;
  la page solo compone queries + componentes; la ampliación de datos
  (clapTotal) va en `lib/queries/get-topic-with-posts.ts`. Cero hex fuera
  de globals.css; cero `@supabase/supabase-js` en componentes/app; sin
  `console.log`; sin migraciones nuevas (RLS intacta); único lockfile
  pnpm; `my-blog.ui.lib.pen` y `ejemplo-harness-subagentes-main/` intactos
  (git limpio sobre ambos). El crayon del TagPill se refactorizó a
  `CrayonStroke` compartido entre las dos variantes — no se duplicó.
- C4: [x] — todo archivo nuevo tiene su test colocado (page, topic-header,
  topic-tabs, featured-story-card, topic-insights, topic-crest); int test
  nuevo de clapTotal con valores exactos del seed; RTL actualizados SIN
  debilitarse (post-card ahora exige 2 links hermanos no anidados y el
  pill con z-10; post-article exige href `/topic/...` en header y foot;
  article.spec pasó de `/#latest` a exigir `^/topic/(nature|essays)$`);
  `./init.sh --full` ejecutado por el reviewer; fidelidad visual abajo.
- C5: [x] — sin archivos sueltos (la captura del reviewer vive en
  `progress/design-refs/review-f13-topic.png`, patrón de reviews
  anteriores); history.md tiene la entrada de la última sesión cerrada
  (f12); la f13 está en su estado correcto (`in_progress`, pendiente de
  cierre del leader).

## Fidelidad visual (vs G1iXn)

**APROBADA** (a falta de la verificación final del leader vía pencil).

- Frame comparado: Topic Page (`G1iXn`, ref `G1iXn.jpeg`) vs captura
  propia full-page 1440 de `/topic/poetry` sobre dev server:
  `progress/design-refs/review-f13-topic.png`.
- Composición idéntica al frame: nav con Topics activo (squiggle) →
  header centrado (crest 92 rotado con stroke+sombra crayon, kicker
  TOPIC, h1 Playfair 54, descripción centrada w520, stats con dots,
  Follow topic primary + Share secondary, fila RELATED con pills) →
  featured card patrón f6 (imagen 560×414 izquierda, pills Featured
  accent-primary + topic, título Playfair, excerpt, meta avatar 32,
  "Read the story" secondary) → tabs (Trending activo con underline
  accent, Latest/Best of the month muted + rule) → grid 3-col de
  PostCards → footer.
- Desviaciones: solo las aceptadas en el explore (stats sin followers,
  crest determinista, botones disabled, sin load-more porque poetry tiene
  ≤6 cards tras el featured). Diferencias de contenido (textos/imágenes
  del seed, Sign In/Get started por sesión anónima) no son composición.

## Cambios requeridos

Ninguno.
