# Implementación — Feature 7: `article_reader`

> Implementer, 2026-06-11. Fuente del diseño:
> `progress/explore_article_reader.md` + `progress/design-refs/b7LwnQ.jpeg`
> (los subagentes no tienen MCP pencil en esta sesión).

## Archivos

### Nuevos

- `src/app/(main)/post/[slug]/page.tsx` — Server Component:
  `getPostBySlug` → `notFound()` si null; compone `PostArticle` (ui pura) +
  sección `MoreStories` full-bleed (`surface-card` + paper-grain multiply,
  padding [40,120,96,120], h2 Playfair 30/700, link "Browse all essays"
  `accent-primary` + `ArrowRight` 16 → `/#latest`, grid de 3 `PostCard`).
  Incluye `generateMetadata` con título y excerpt del post.
- `src/components/ui/post-article.tsx` — Article Wrap `ZVcG1` presentacional
  (cero fetching, shape estructural `ArticlePost` compatible con
  `PostDetail`, mismo patrón que `PostCardPost`):
  - Header 720 gap 20 centrado: TagPill del primer topic, h1 Playfair
    `text-5xl` (48)/700 lh 1.15 centrado, excerpt Inter 18 lh 1.6 width 600,
    byline space-between pt 12 (Avatar 44 + autor Geist 14/600 +
    "Jun 8, 2026 · N min read" Geist 13 muted; iconos lucide
    Bookmark/Share/Ellipsis 20px `text-secondary`).
  - Hero 860×460 `rounded-xl` + `shadow-featured` (fallback
    `surface-secondary`, como PostCard).
  - Body 720 gap 28: `content.split(/\n\n+/)` → `<p>` Inter 17 lh 1.7
    (el seed es texto plano, sin parser).
  - Foot 720 gap 32 pt 8: divider `border-subtle`, tag row con TODOS los
    topics, Author Bio Card (radius-xl, surface-card + grain multiply,
    shadow-featured, padding 28/32, Avatar 64, nombre Playfair 20/700 h2,
    bio Inter 14 lh 1.55, Follow secondary).
- `src/lib/related-posts.ts` — `selectRelatedPosts` util pura: posts del
  primer topic (excluye el actual, máx. 3) + relleno del feed sin duplicar.
- `src/lib/related-posts.test.ts` — 5 tests unit de la selección.
- `src/components/ui/post-article.test.tsx` — 9 tests RTL (h1, byline con
  año, párrafos, pills sin link, bio card, Follow único botón deshabilitado
  honesto, iconos aria-hidden, placeholder de cover, sin published_at).
- `e2e/article.spec.ts` — home → click PostCard → `/post/[slug]` con h1;
  artículo del seed con byline con año + More stories + link a `/#latest`;
  slug inexistente → status 404.

### Modificados

- `src/lib/format-date.ts` — `formatPostDate` parametrizada con
  `{ withYear }` (byline "Jun 8, 2026"); las cards siguen usando el formato
  corto sin tocar sus call sites.
- `src/lib/format-date.test.ts` — +2 tests de `withYear` (formato y UTC).
- `progress/current.md` — bitácora al día.

## Decisiones (todas dictadas por el explore del leader)

- **Relacionados sin query nueva:** composición en la page con
  `getTopicWithPosts` + `getFeedPosts` (limit 7: peor caso 3 del topic +
  el actual entre los más recientes) y la util pura `selectRelatedPosts`
  con test unit. La lógica queda testeada y la page solo compone.
- **Iconos del byline decorativos** (`aria-hidden`, sin botones muertos):
  la f11 los convierte en acciones reales.
- **TagPills del foot sin link** (la f13 los enlaza a `/topic/[slug]`).
- **Follow deshabilitado honesto** con `title`, mismo patrón que Subscribe
  (f6). Es el único `<button>` del artículo (test lo verifica).
- **"Browse all essays" → `/#latest`**: `/topic/[slug]` no existe hasta la
  f13; nada de `#` muerto.
- **Reading time reutilizado** de `src/lib/reading-time.ts` (f6): su test
  unit ya cubre la acceptance, no se duplicó nada.
- **E2E del click home→artículo solo en desktop-1440** (`test.skip(isMobile)`
  documentado en el spec): la home no es responsive hasta la f21 — a 390 el
  layout desktop se solapa y el click no es estable; la acceptance de la f21
  añade explícitamente el E2E mobile home → artículo. Los otros dos tests
  del spec (goto directo + 404) corren en ambos projects.
- Sin dependencias nuevas.

## Verificación

- `./init.sh` → **verde**: lint limpio, typecheck limpio, cero hex fuera de
  globals.css, **17 test files / 94 tests unit verdes** (eran 78 al cierre
  de la f6).
- E2E con stack arriba (`pnpm run e2e`, Supabase local OK):
  **7 passed, 1 skipped** (el skip documentado de mobile) — incluye
  `home.spec.ts` sin regresiones.

## Comparación visual vs `b7LwnQ.jpeg`

Captura propia a 1440 full-page:
`progress/design-refs/impl-f7-article-full.png`
(`pnpm exec playwright screenshot` sobre `/post/el-rio-recuerda`).

Coincide sección a sección:

- Header: pill del topic, título Playfair centrado, excerpt centrado
  width 600, byline (avatar 44 + nombre + fecha con año · min read) con los
  3 iconos a la derecha. ✓
- Hero 860×460 radius-xl con la doble sombra suave. ✓
- Cuerpo 720 en Inter 17/1.7 con gap 28 entre párrafos. ✓
- Foot: divider, pills de todos los topics, bio card (avatar 64, nombre
  Playfair, bio, Follow secondary a la derecha). ✓
- More Stories: banda full-bleed `surface-card`, "More stories like this" +
  "Browse all essays →" naranja, 3 PostCards. ✓

**Desviaciones conocidas y aceptadas** (registradas en el explore):

1. El Pull Quote (barra accent + cita Playfair itálica) y el Subheading
   (Playfair 28/700) del frame son contenido demo del diseño, no
   reproducible con el `content` plano del seed (la acceptance pide la
   tipografía Playfair/Inter, no ese contenido).
2. El frame termina en More Stories sin footer; el footer global del layout
   `(main)` permanece (decisión del explore: no contradice el diseño).

## Pendiente

- Reviewer: veredicto en `progress/review_article_reader.md` (incluye
  `./init.sh --full` y su propia captura).
- No marcado `done` (lo hace el flujo leader/reviewer).
