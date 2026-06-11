# Explore — Home Feed (feature 6: home_feed)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get` (readDepth
> 5-6, includePathGeometry) contra `my-blog.ui.lib.pen`. Los subagentes NO
> tienen acceso al MCP pencil: este archivo + los PNG/JPEG de
> `progress/design-refs/` son la fuente de verdad del diseño. Complementa a
> `explore_ui_core_components.md` (crayon/Button/TagPill/Avatar) y
> `explore_top_nav_footer_layout.md` (nav/footer, ya implementados en la f3).

## Referencias visuales exportadas (usar con Read — son imágenes)

| Archivo | Nodo | Contenido |
|---|---|---|
| `progress/design-refs/W4saxa.png` | W4saxa | Post Card (2x) |
| `progress/design-refs/yKEKm.png` | yKEKm | Hero (1x) |
| `progress/design-refs/OCTnb.jpeg` | OCTnb | Featured Card (1x, jpeg: el export png de ese nodo falla) |
| `progress/design-refs/eqcW9.png` | eqcW9 | Newsletter (1x) |
| `progress/design-refs/wcsxw.png` / `lrZTn.png` | — | Nav y Footer (f3, ya en código) |

## Estructura del frame Home `ogQAa`

Frame vertical 1440, fill `$surface-primary`, clip. Hijos en orden:
Nav (ref `wcsxw`, ya en el layout `(main)`) → Hero `yKEKm` → Featured
`rGUkQ` → Feed `N2N2N` → Newsletter `eqcW9` → Footer `lrZTn` (ya en el
layout). **La page `/` solo implementa Hero + Featured + Feed + Newsletter**
(el chrome lo pone el route group de la f3).

## Hero — `yKEKm`

Horizontal, `justifyContent: center`, gap 24, `padding: [72,64,48,64]`:

- **Illustration Left `wXHbn`**: frame 220×260, rotación 2° CCW del .pen
  (= `rotate(-2deg)` en CSS), `cornerRadius: $radius-xl`, clip, imagen
  `public/images/generated-1781130702708.png` (object-cover), stroke
  `#5B4636` 1.5 (var crayon) + sombra `#5B463652` offset (2,3) — el mismo
  combo crayon de los botones.
- **Hero Center `frZ5L`**: vertical, gap 24, width 620, alignItems center:
  - Kicker `d76Vr`: pill fill `$accent-secondary`, radius-full,
    padding [6,16], gap 8 → icono lucide `sparkles` 14 `$text-primary` +
    "New stories every morning" Geist 12/500 `$text-primary`.
  - Título: "Stories worth slowing down for" — Playfair (`$font-heading`)
    58/700, lineHeight 1.12, centrado, ancho completo del center.
  - Subtítulo: "A quiet corner of the internet where writers share essays,
    field notes and small wonders." — Inter 17 normal, lineHeight 1.6,
    centrado, width 480, `$text-secondary`.
  - Hero Actions (gap 14): Button Primary "Start reading" (143×42) y
    Button Secondary "Become a writer" (166×42). Destinos sugeridos:
    primary → ancla al feed (`#latest`) o `/post` del primero NO — mejor
    ancla; secondary → `/signup` (decisión final del implementer, sin
    rutas inventadas).
  - Trust (gap 8): lucide `feather` 14 `$accent-primary` + "2,400 writers ·
    18k weekly readers" Geist 13 `$text-muted` (copy estático del diseño).
- **Illustration Right `ufd27`**: 220×260, rotación -2° CCW (= `rotate(2deg)`
  CSS), imagen `public/images/generated-1781130700460.png`, mismo
  stroke/sombra crayon.

## Featured Section — `rGUkQ`

Vertical, `padding: [24,120,64,120]`. Un solo hijo:

**Featured Card `OCTnb`**: frame horizontal, clip, `$radius-xl`, fill DOBLE
(`$surface-card` + `images/paper-grain.png` blendMode multiply — igual que
el body global de la f1), DOBLE sombra suave: (0,2,blur 4, `#00000008`) y
(0,12,blur 32, `#0000000f`) → definir como vars/clase en globals.css si
hacen falta hex (cero hex fuera de globals.css):

- **Featured Image `mWJu7`**: 560×414, imagen = cover del post destacado.
- **Featured Content `p4upak`**: vertical, justify center, gap 16,
  padding [40,48], width fill:
  - Top Row (gap 10): TagPill variante **destacada** con fill
    `$accent-primary` y texto "Featured" + TagPill normal con el topic del
    post. ⚠️ El TagPill de la f2 tiene fondo fijo `$accent-secondary`:
    extenderlo con una prop de variante/tono (mismo patrón que el `href`
    del Button en la f3), sin duplicar el componente.
  - Título: Playfair 36/700, lineHeight 1.18.
  - Excerpt: Inter 16 normal, lineHeight 1.6, `$text-secondary`.
  - Meta (gap 10, center): Avatar 32 + autor Geist 13/500 `$text-primary` +
    dot (ellipse 3×3 `$text-muted`) + "Jun 8 · 12 min read" Geist 13
    `$text-muted`.
  - Action (padding-top 8): Button Secondary "Read the story" (154×42) →
    `/post/[slug]` del post destacado (la ruta existe en la f7; el link ya
    puede apuntar ahí).

## Feed Section — `N2N2N`

Vertical, gap 36, `padding: [0,120,72,120]`:

1. **Tabs `KE8wq`** (fila, width fill): "Latest" activo (Geist 14/600
   `$text-primary` + subrayado rect 2px `$accent-primary` del ancho del
   label) y "Popular", "Following", "Audio" inactivos (Geist 14 normal
   `$text-muted`, subrayado transparente); cada tab con padding-right 28;
   al final un elemento fill-width con rule 1px `$border-subtle` alineada
   a la altura de los subrayados. **Decisión:** en la f6 los tabs son
   presentacionales — "Latest" es el único real (el feed). Render
   accesible sin interacción falsa (p. ej. texto plano, NO botones que no
   hacen nada); nada de lógica de tabs.
2. **Post Grid `n3OBEE`**: vertical gap 48; filas horizontales gap 40 con
   3 Post Cards `width: fill_container` (~373px en 1440). El diseño
   muestra 6 posts (2 filas). En código: grid de 3 columnas gap 40/48 con
   los posts published del seed ordenados por `published_at` desc
   (acceptance) — el número de filas sale de los datos, no fijo.
3. **Load More Row**: centrado, padding-top 12, Button Secondary "Show
   more stories" (183×42). **Decisión:** sin paginación en la f6 (no está
   en el acceptance). Implementación honesta mínima a elegir por el
   implementer: o mostrar un nº inicial (p. ej. 6) y expandir client-side
   a los ya cargados, o no renderizar el botón cuando no hay más posts.
   PROHIBIDO un botón que no hace nada.

## Post Card — `W4saxa` (componente reutilizable)

Vertical, width 380 en el componente (en el grid va `fill_container`),
gap 16:

- **Cover `SVV2l`**: width fill, height 220, `$radius-xl`, clip, fill
  `$surface-secondary` como placeholder → imagen = `cover_image` del post
  (object-cover).
- **Body `Q616k`** (vertical, gap 10): TagPill con el topic del post →
  Título Playfair 24/700 lineHeight 1.2 `$text-primary` → Excerpt Inter 14
  normal lineHeight 1.55 `$text-secondary`.
- **Meta `Aw8Zi`** (gap 10, alignItems center): Avatar 28 (avatar_url del
  autor) + nombre Geist 13/500 `$text-primary` + dot ellipse 3×3
  `$text-muted` + "Jun 4 · 6 min read" Geist 13 `$text-muted`.
- La card entera navega a `/post/[slug]` (la f7 hará E2E de ese click):
  link accesible (título como nombre accesible; sin nested links — el
  autor NO es link dentro de la card en este diseño).
- Ubicación: `src/components/` según architecture.md (recibe el post por
  props, CERO fetching dentro).

## Newsletter — `eqcW9`

Vertical, `padding: [0,120,80,120]`. Un hijo:

**Newsletter Card `uDSdb`**: horizontal, gap 44, padding [44,56],
`$radius-xl`, fill DOBLE (`$accent-secondary` + paper-grain multiply),
stroke crayon `#5B4636` 1.5 + sombra crayon `#5B463652` (2,3), alignItems
center:

- **Mail Plate Left `v1gusi` / Right `p4B5e`**: 200×215, rotación ±2° (CCW
  en el .pen: left 2 → CSS -2deg; right -2 → CSS 2deg), imágenes
  `generated-1781133764458.png` / `generated-1781133765031.png`, radius-xl,
  stroke+sombra crayon.
- **Newsletter Center `ghhKc`** (vertical, gap 16, fill, center):
  - Kicker pill fill `$surface-card` radius-full padding [6,16] gap 8:
    lucide `mail` 13 `$accent-primary` + "THE SUNDAY LETTER" Geist 11/600
    letterSpacing 1.2 `$text-primary`.
  - Título "One good story, every Sunday" Playfair 32/700.
  - Sub "Our editors pick the week's most quietly brilliant piece and send
    it with their notes. No noise, ever." Inter 15 lineHeight 1.6 width 460
    centrado `$text-secondary`.
  - Form (padding-top 8, gap 12): **Email Input** 320×43 — fill `#FFFFFF`
    (var blanca ya existente), radius-full, padding [13,20], placeholder
    "you@example.com" Inter 14 `$text-muted`, + crayon outline ABSOLUTO
    (path viewBox `0 0 320 44`, stroke `#5B4636` 1.3, linecap/join round,
    `preserveAspectRatio="none"`, la MISMA geometry del Search Pill de la
    f3: `M22 3c68-1.5 208 1 276-0.5 12-0.5 19 6.5 18.5 19.5-0.5 11-6.5
    19.5-19.5 19-67 2.5-202-0.5-273 1-12 0.6-20.5-6-20-19.5 0.4-12.5
    7-18.9 18-19.5z`) + **Subscribe** Button Primary (122×42).
  - Trust: "Join 18,000 readers · one email a week · unsubscribe anytime"
    Geist 12 `$text-muted`.
- 4 **Sparkle Marks** decorativos absolutos (lucide `sparkle`,
  `$accent-primary`): 16px@(70,36), 18px@(1115,52) rot 15°, 13px@(150,250)
  rot 30°, 15px@(1052,238) rot -20° (CCW). `aria-hidden`.
- **Decisión:** la newsletter es visual en la f6 (no existe feature de
  suscripciones). Input real con label accesible; el submit no debe fingir
  éxito (no-op honesto o input deshabilitado con title; decisión del
  implementer documentada). Sin estados fake.

## Datos (features 4-5, ya done)

- La page `/` es Server Component: usa las queries tipadas de
  `src/lib/queries/` con el client de `src/lib/supabase/server.ts` —
  `getFeedPosts` (feed: published, `published_at` desc) y
  `getFeaturedPosts` (destacado por claps; el review de la f5 anotó que
  suma claps en memoria — usable tal cual). LEE las firmas reales antes de
  usarlas; nada de supabase-js directo en componentes.
- Covers (`posts.cover_image`) y avatares (`profiles.avatar_url`) del seed
  apuntan a `public/images/` — verificado: las 5 ilustraciones del Hero /
  Newsletter también existen ahí.
- **Tiempo de lectura**: el diseño muestra "Jun 4 · 6 min read". No hay
  campo en la DB → util pura (p. ej. `src/lib/reading-time.ts`, ~200-230
  wpm sobre `content`) CON test unit. ⚠️ La f7 exige exactamente esa util
  ("util pura con test unit") — créala aquí bien hecha y la f7 la reutiliza.
- Formato de fecha "Jun 4": `Intl.DateTimeFormat('en-US', {month:'short',
  day:'numeric'})` — sin dependencias nuevas.
- E2E smoke (acceptance): `/` responde y muestra ≥3 posts — en `e2e/`
  (corre con `./init.sh --full`, Supabase arriba + seed).

## Protocolo de fidelidad visual adaptado (sin MCP en subagentes)

1. Implementer: compara contra los PNG/JPEG de design-refs (Read) y
   registra en `progress/impl_home_feed.md`.
2. Reviewer: `pnpm dev` + `pnpm exec playwright screenshot --full-page
   --viewport-size=1440,900 http://localhost:3000/
   progress/design-refs/review-f6-home-full.png` y compara sección a
   sección contra yKEKm.png / OCTnb.jpeg / W4saxa.png / eqcW9.png.
   Veredicto en `progress/review_home_feed.md`.
3. El leader hace la comparación final contra el frame completo `ogQAa`
   vía `pencil get_screenshot` antes de cerrar.
