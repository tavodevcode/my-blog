# Implementación — Feature 12: author_profile

> Implementer, 2026-06-11. Fuente de verdad de diseño:
> `progress/explore_author_profile.md` + `progress/design-refs/n48PY.jpeg`
> (sin MCP pencil en esta sesión).

## Archivos nuevos

- `src/lib/queries/get-author-stats.ts` + `get-author-stats.int.test.ts` —
  stats reales del perfil: `stories` (count exact de posts published) y
  `claps` (suma de counts vía embed `posts!inner` filtrado por autor y
  status published). Query propia (patrón f5) en vez de computarla sobre
  `getAuthorPosts`: testeable aislada y reutilizable por f15/f18. El filtro
  `status=published` es explícito para que el propio autor logueado (que ve
  sus drafts por RLS) obtenga los mismos counts públicos.
- `src/components/ui/author-profile-header.tsx` + test — Profile Header
  IUrky: avatar 116 (stroke crayon 2px + sombra; placeholder sin avatar),
  nombre Playfair 42 (h1), bio Inter 16 w520, stats "N stories · N claps"
  con dots 3×3 y plural honesto, Follow (primary) y Message (secondary)
  **disabled honestos con title**, 3 sparkles absolutos aria-hidden.
- `src/components/ui/author-profile-tabs.tsx` + test — tabs EV79R
  presentacionales (patrón FeedTabs de la f6): Stories activo con underline
  accent, About/Saved texto plano muted, cero botones/links muertos.
- `src/components/ui/author-stories-grid.tsx` + test — Stories Column:
  grid 2-col gap 40/48 de PostCards (la meta muestra al propio autor, como
  el diseño), 4 visibles → "Show all N stories" (N real) expande
  client-side y desaparece; oculto si ≤4; estado vacío honesto
  ("No stories yet.") para perfiles sin posts (usuarios nuevos).
- `src/components/ui/author-about-card.tsx` + test — About Card 332:
  "About {nombre}" (h2), fila calendar "Joined {Mes Año}" REAL desde
  `profiles.created_at`, rule, WRITES ABOUT + TagPills de topics reales
  (bloque omitido sin topics), postcard plate 170 rotado 1.5° con
  `generated-1781140666323.png` (alt='' + aria-hidden) y caption Geist 11.
- `src/app/(main)/author/[username]/page.tsx` — composición pura:
  `getAuthorByUsername` (null → `notFound()`), `Promise.all` de posts +
  stats, batch `getBookmarkedPostIds` (f11), topics distinct por slug,
  `generateMetadata` con nombre y bio. Nav/Footer del layout (main);
  Authors queda activo por el `sectionPrefix: '/author/'` ya existente.
- `e2e/author.spec.ts` — (1) artículo del seed → click "Maya Linde" del
  byline → `/author/mayalinde` con h1, stats reales, ≥1 card, about card y
  Follow/Message disabled; (2) perfil de junokade (no tocado por otros
  E2E): bio del seed, exactamente 4 published, sin botón expandir y sin el
  draft; (3) username inexistente → 404. Asserts relativos (≥/regex) donde
  los E2E de write/engagement mutan datos de mayalinde.

## Archivos modificados

- `src/lib/format-date.ts` (+test) — `formatMonthYear` ("March 2024", UTC)
  para la fila Joined.
- `src/components/ui/post-article.tsx` (+test) — **entrada al perfil**
  (acceptance E2E): el nombre del byline es ahora un Link stretched
  (`after:inset-0` sobre el bloque avatar+nombre, mismo patrón que el
  título de PostCard: un solo link, nombre accesible) y el nombre de la
  Author Bio Card enlaza dentro del h2. `ArticlePost.author` añade
  `username` (getPostBySlug ya lo seleccionaba). Tests RTL actualizados:
  los únicos links del artículo son los 2 del autor con href
  `/author/martaellison`; las pills siguen sin enlazar (f13).
- `progress/current.md` — bitácora al día.

## Decisiones (todas del explore, ninguna nueva de cosecha propia)

- Stats reales "N stories · N claps"; sin followers/following fake.
- About card sin map-pin/website (no existen en el esquema).
- Follow/Message deshabilitados honestos con title.
- PostCard sin link de autor en la meta (la card entera ya es link);
  la entrada al perfil es por el artículo, como pide el acceptance.
- Estado vacío "No stories yet." (no está en el diseño; evita una columna
  en blanco para usuarios nuevos con perfil público). Única adición menor.

## Verificación

- `./init.sh` **verde**: lint, typecheck, 247 unit en 50 archivos.
- `pnpm e2e e2e/author.spec.ts e2e/article.spec.ts` **verde** (10 passed,
  2 skipped mobile-click hasta f21/f22).
- Suite E2E completa **verde** (23 passed, 7 skipped).
- Tras los E2E (posts/claps nuevos de mayalinde), `pnpm test:int` **verde
  SIN reset**: 66 tests en 17 archivos (incluye los 3 nuevos de
  getAuthorStats: junokade exacto 4/20, mayalinde relativo, id sin filas
  0/0).
- Dev servers matados (puerto 3000 libre).

## Fidelidad visual (vs n48PY.jpeg)

Captura full-page a 1440: `progress/design-refs/impl-f12-author.png`
(dev server + `playwright screenshot`; no hay MCP Claude Preview en esta
sesión — el reviewer debe repetir su captura).

- Header: avatar 116 con stroke crayon + sombra, nombre Playfair 42, bio
  centrada w520, stats con dots, Follow primary + Message secondary,
  sparkles decorativos. ✔ fiel.
- Tabs: Stories activo con underline accent + About/Saved muted + rule. ✔
- Contenido: grid 2-col de PostCards (meta = propio autor) + About Card
  332 con grain, Joined real, WRITES ABOUT con pills y postcard plate
  rotado con caption. ✔ fiel.
- Botón "Show all 16 stories" centrado (N real de la DB). ✔
- Desviaciones aceptadas (listadas en el explore): stats reales en vez de
  "followers/following"; about card sin filas location/website; los textos
  y covers difieren (datos reales del seed + posts e2e).

## Pendiente para el reviewer

- `./init.sh` y `./init.sh --full` + captura propia
  (`review-f12-author.png`) y veredicto en `progress/review_author_profile.md`.
