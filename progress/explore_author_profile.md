# Explore — Author Profile (feature 12: author_profile)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/n48PY.jpeg` son la fuente de verdad.

## Frame Author Profile — `n48PY` (1440, vertical, surface-primary)

Nav (Authors activo — sale gratis del TopNav por ruta `/author/*`) →
Profile Header → Profile Tabs → Profile Content → Footer (el global del
layout `(main)`).

### Profile Header `IUrky` — vertical, gap 18, centrado, padding [56,120,40,120]

- **Big Avatar**: ellipse 116×116, imagen `avatar_url`, stroke crayon
  `#5B4636` **2px** + sombra crayon (2,3).
- Nombre: Playfair 42/700.
- Tagline (= `bio`): Inter 16, lineHeight 1.6, centrado, width 520,
  `$text-secondary`.
- **Stats** (gap 10, Geist 13/500 `$text-primary`, dots 3×3 muted):
  el diseño muestra "24 stories · 1.8k followers · 312 following". NO hay
  tabla follows en el esquema → **Decisión:** stats REALES: "N stories"
  (posts published) **· "N claps"** (suma de claps recibidos en sus posts).
  Sin followers/following fake.
- **Actions** (gap 14, padding-top 6): Follow primary 95×42 y Message
  secondary 115×42 — **ambos deshabilitados honestos** con `title`
  (acceptance: "follow visual"; no hay backend de follows/mensajes).
- 3 sparkles decorativos absolutos (15@(420,70) rot10, 13@(990,90) rot-15,
  12@(470,210) rot25), aria-hidden.

### Profile Tabs `EV79R` — padding [0,120]

"Stories" activo (Geist 14/600 + underline 2px accent 52w) + "About" y
"Saved" muted + rule fill — **presentacionales** como los tabs de la f6
(texto plano, sin botones muertos). Stories es el contenido real.

### Profile Content `c1hDLc` — horizontal, gap 48, padding [40,120,72,120]

- **Stories Column** (fill): grid de **2 columnas** gap 40/48 de PostCards
  (¡ojo: los PostCard del perfil muestran al PROPIO autor en la meta —
  como en el diseño!) + botón secondary centrado "Show all N stories"
  (padding-top 8) con N real. **Decisión:** patrón expand de la f6
  (mostrar 4 → expandir client-side; ocultar botón si ≤4); reutiliza/adapta
  FeedGrid si encaja o crea variante 2-col.
- **About Card** (width 332, `$surface-card`+grain multiply, radius-xl,
  stroke crayon 1.5 + sombra crayon, padding 24, gap 20):
  - "About {nombre}" Playfair 20/700.
  - Filas (gap 10, icono 15 `$accent-primary` + texto Geist 13
    `$text-secondary`): el diseño trae map-pin (location), calendar
    ("Joined March 2024") y link (website). location/website NO existen en
    el esquema → **Decisión:** solo la fila calendar con "Joined {Mes
    Año}" REAL desde `profiles.created_at` (extiende format-date si hace
    falta variante mes-año). Omitir map-pin y link (desviación documentada).
  - Rule 1px → "WRITES ABOUT" Geist 12/500 letterSpacing 1 muted → tags:
    TagPills con los topics REALES del autor (distinct de sus posts
    published; si no tiene, omite el bloque).
  - **Postcard Plate**: height 170, radius-lg, rotación -1.5° (= CSS
    `rotate(1.5deg)`), imagen decorativa
    `public/images/generated-1781140666323.png` (verificada en disco),
    stroke crayon 1.5 + sombra; caption "Postcard from this month's field
    trip" Geist 11 muted. Decorativa estática (aria-hidden la imagen).

## Datos / rutas

- Ruta `src/app/(main)/author/[username]/page.tsx` (Server Component):
  `getAuthorByUsername` (f5; null → `notFound()`) + `getAuthorPosts` (f5).
  Stats: counts reales (query nueva patrón f5 con int test si hace falta;
  claps recibidos = suma sobre sus posts).
- **Username inexistente → 404** (acceptance).
- **Enlace de entrada** (acceptance E2E: "desde un artículo, click en el
  autor lleva a su perfil"): en el byline del artículo, avatar + nombre →
  link a `/author/[username]` (nombre accesible); también el nombre de la
  Author Bio Card del artículo. NO conviertas la PostCard meta en link
  anidado (la card entera ya es link).
- `generateMetadata` con el nombre del autor.

## Tests / E2E

- RTL de la página/los componentes nuevos (header con stats reales, about
  card sin filas fake, tabs presentacionales).
- Int test de la query de stats si es nueva.
- E2E `e2e/author.spec.ts`: desde un artículo del seed, click en el autor
  del byline → `/author/[username]` con h1 del nombre y ≥1 PostCard; y
  username inexistente → 404. Re-ejecutable. (Los posts e2e de la f10
  publican con una autora del seed: los counts del perfil deben salir de
  la DB real, no asserts de igualdad frágiles con el seed — usa ≥ o filtra.)

## Protocolo de fidelidad visual

1. Implementer: compara contra `n48PY.jpeg` (desviaciones aceptadas: stats
   reales en vez de followers/following; about card sin map-pin/link;
   Follow/Message disabled) y registra en `progress/impl_author_profile.md`.
2. Reviewer: captura `/author/<username-del-seed>` a 1440 full-page
   (`review-f12-author.png`) y compara. `./init.sh` y `--full` verdes.
3. Leader: comparación final vía pencil contra n48PY.
