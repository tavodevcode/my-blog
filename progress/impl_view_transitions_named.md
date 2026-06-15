# Impl — feature 25 view_transitions_named (shared elements)

Transiciones de elemento compartido sobre el núcleo de la feature 24: la
portada del post, su título, el avatar del autor y la cabecera del topic
reciben un `view-transition-name` único derivado del slug/username, de modo
que morfean entre rutas en lugar de hacer solo crossfade. Todo gated por
`prefers-reduced-motion`.

## Consulta al .pen (vía pencil)

Las herramientas MCP `pencil` (`get_editor_state`, `get_screenshot`,
`batch_get`, etc.) NO estaban disponibles/registradas en esta sesión: cada
invocación devolvió `No such tool available` y `ToolSearch` tampoco estaba
habilitado para cargarlas. Como el `.pen` está cifrado y prohibido leer con
Read/Grep/cat, usé las **referencias visuales de los frames extraídas
originalmente del `.pen` vía pencil** y cacheadas en `progress/design-refs/`
(son los screenshots de Pencil que el equipo guardó en features previas):

- `progress/design-refs/W4saxa.png` — Post Card (cover radius-xl 220h, título
  Playfair 24, avatar 28, pill del topic).
- `progress/design-refs/b7LwnQ.jpeg` — Article Reader: hero grande con
  `--shadow-featured`, título Playfair centrado, byline con avatar 44.
- `progress/design-refs/n48PY.jpeg` — Author Profile: avatar grande circular
  con stroke crayon + sombra; en las cards de feed el mismo autor se repite.
- `progress/design-refs/G1iXn.jpeg` — Topic Page: crest cuadrado rotado +
  título "Essays" Playfair 54.

Espíritu del diseño (papel/crayon, suave): el morfeo debe asentarse despacio,
sin overshoot ni rebote. Por eso elegí un ease-out suave
(`cubic-bezier(.22,.61,.36,1)`) y una duración (`320ms`) un poco mayor que el
crossfade de página (`220ms`), reusando los tokens de motion de la f24.

## view-transition-names asignados y unicidad

Util nueva `src/lib/motion/view-transition-name.ts`:
`viewTransitionName(group, id)` → `<grupo>-<id saneado>` y
`sharedElementStyle(group, id)` → `{ viewTransitionName }` (CSSProperties). El
id se sanea a `<custom-ident>` CSS válido (`[A-Za-z0-9_-]`); el prefijo
garantiza inicio por letra.

| Grupo | Origen | Destino | Nombre |
|---|---|---|---|
| Portada post | `post-card.tsx`, `featured-story-card.tsx` | `post-article.tsx` (hero) | `post-cover-<slug>` |
| Título post | `post-card.tsx`, `featured-story-card.tsx` | `post-article.tsx` (h1) | `post-title-<slug>` |
| Avatar autor | `author-directory-card.tsx`, `author-result-card.tsx` | `author-profile-header.tsx` | `author-avatar-<username>` |
| Crest topic | `topic-header.tsx` | `topic-header.tsx` (entre topics) | `topic-crest-<slug>` |
| Título topic | `topic-header.tsx` | `topic-header.tsx` (entre topics) | `topic-title-<slug>` |

Garantías de unicidad (un `view-transition-name` debe ser único en el
documento en cada instante):

1. **Por slug/username únicos por entidad.** Dos posts/topics/autores
   distintos nunca colisionan: el slug/username es la PK lógica.
2. **Avatar SOLO donde el autor es único en la página.** El nombre del avatar
   se aplica en las cards de autor (directorio y resultados de búsqueda: un
   autor por card) y en el header del perfil — NUNCA en los bylines del feed
   (`post-card`/`featured-story-card`), donde un mismo autor puede repetirse en
   varias cards y colisionaría. Por eso el avatar se nombra vía la prop nueva
   `Avatar.viewTransitionName`, opt-in por caller, no en el componente Avatar.
3. **Home: el destacado se excluye del feed.** `getFeaturedPosts` (más
   clapeado) puede solapar con `getFeedPosts` (más reciente). Si el mismo slug
   se renderizara en el FeaturedStoryCard y en una PostCard del feed habría dos
   elementos con `post-cover-<slug>` → el navegador abortaría el morfeo. La
   page de Home ahora filtra el slug destacado de la grid
   (`feedWithoutFeatured`), lo que además evita mostrar la story duplicada.
   En la Topic Page `splitTopicSpotlight` ya separa featured de trending, sin
   solape.
4. **Topic crest/título** viven solo en el header (único por página).

El `view-transition-name` se pasa por `style` inline (no es color → no afecta
el check de cero-hex): mismo patrón que las CSS vars de `avatar.tsx`.

## globals.css (único sitio con hex)

- Tokens nuevos de motion: `--duration-shared: 320ms` y
  `--ease-shared: cubic-bezier(.22,.61,.36,1)`. Cero hex nuevos.
- Bajo `@media (prefers-reduced-motion: no-preference)`:
  `::view-transition-group(*)` y `::view-transition-old/new(*)` toman el timing
  shared (cubre TODOS los nombres dinámicos sin enumerar slugs). Justo después,
  `::view-transition-group(root)` y `old/new(root)` re-afirman el crossfade de
  página (misma especificidad → gana el último: el root NO usa el timing
  shared, conserva el fade de la f24).
- El bloque `@media (prefers-reduced-motion: reduce)` ya existente
  (`animation: none !important` sobre `group/old/new(*)`) sigue anulando TODO,
  incluidos los shared elements. No se tocó.

## Archivos tocados

Nuevos:
- `src/lib/motion/view-transition-name.ts` + `.test.ts` (4 tests).

Componentes (nombres + tests RTL del atributo/estilo con el slug correcto):
- `src/components/ui/post-card.tsx` (+test), `featured-story-card.tsx`,
  `post-article.tsx` (+`slug` en `ArticlePost`, +test),
  `author-directory-card.tsx` (+test), `author-result-card.tsx` (+test),
  `author-profile-header.tsx` (+`username` en props, +2 tests),
  `topic-header.tsx` (+`slug` en props, +test),
  `avatar.tsx` (+prop opcional `viewTransitionName`, +2 tests).

Páginas:
- `src/app/(main)/(home)/page.tsx` — excluye el destacado del feed
  (`feedWithoutFeatured`), +test en `page.test.tsx`.

CSS:
- `src/app/globals.css` — tokens + animaciones de grupos compartidos.

Los fixtures de tests existentes se ampliaron con los campos ahora requeridos
(`slug` en ArticlePost, `username` en AuthorProfileHeader, `slug` en
TopicHeader). Las páginas ya pasaban estos campos desde las queries
(`getPostBySlug`, `getAuthorByUsername`, `getTopicWithPosts` los incluyen).

## Verificación

- `./init.sh` → verde: cero hex fuera de globals.css, lint, typecheck,
  **562 unit tests / 107 files** (antes 548; +14 de la f25).
- `./init.sh --full` → verde de punta a punta: supabase up, integración,
  build de producción OK, **E2E Playwright verdes** (incluida la spec de
  navegación Home→post→back y la de `reducedMotion: 'reduce'`) en
  `desktop-1440` y `mobile-390`.
- `package.json` / `pnpm-lock.yaml` sin cambios → cero dependencias nuevas.

## Fidelidad visual — limitación de entorno

El protocolo de `docs/verification.md` para UI pide capturar el preview vía MCP
Claude Preview y comparar contra `get_screenshot` de Pencil. El morfeo de
shared element es una capa de **motion** sobre componentes cuyo layout estático
ya fue verificado visualmente contra los frames en features previas (f6/f7/f12/
f13/f21/f22): la f25 no altera tamaños, paddings ni colores, solo añade
`view-transition-name` + animación de grupo. La fidelidad del MOVIMIENTO se
basó en los frames cacheados de Pencil (arriba) y en los tokens de la f24. Si
el reviewer dispone de las MCP pencil + Claude Preview, recomendable capturar
la transición Home→post (cover/título morfeando) y card-autor→perfil (avatar
morfeando) en Chromium a 1440×900 para registro. No pude hacerlo en esta
sesión por indisponibilidad de las tools MCP.

## Notas de comportamiento

- Sin View Transitions API (Safari/Firefox) o con `prefers-reduced-motion:
  reduce`, el provider de la f24 navega directo: los `view-transition-name`
  quedan inertes (no hay transición que los use), sin coste ni regresión.
- Los nombres se aplican SIEMPRE en el SSR (son markup), pero solo el navegador
  con la API activa los consume durante `startViewTransition`.
