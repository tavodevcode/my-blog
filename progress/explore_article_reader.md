# Explore — Article Reader (feature 7: article_reader)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7, includePathGeometry) contra `my-blog.ui.lib.pen`. Los
> subagentes NO tienen acceso al MCP pencil: este archivo +
> `progress/design-refs/b7LwnQ.jpeg` (frame completo, 1x) son la fuente de
> verdad. Complementa a `explore_home_feed.md` (PostCard W4saxa,
> `--shadow-featured`) y `explore_ui_core_components.md`.

## Frame Article Reader — `b7LwnQ`

Vertical 1440, fill `$surface-primary`, clip. Hijos: Nav (ref `wcsxw`, ya lo
pone el layout `(main)` de la f3) → **Article Wrap `ZVcG1`** (vertical,
gap 40, padding-top 56, alignItems center). El frame NO incluye Footer
explícito tras More Stories; el footer global del layout `(main)` se queda
(no contradice el diseño, el frame simplemente termina ahí).

## Article Wrap — 4 bloques en orden

### 1. Article Header `dd4hL` — width 720, vertical, gap 20, centrado

- TagPill con el topic principal del post.
- Título: Playfair (`$font-heading`) **48/700**, lineHeight 1.15, centrado.
- Subtítulo (= `excerpt` del post): Inter 18 normal, lineHeight 1.6,
  centrado, width 600, `$text-secondary`.
- **Byline `R8Oros`**: width fill, space-between, padding-top 12:
  - Izq (gap 12): Avatar **44** + columna gap 3: autor Geist 14/600
    `$text-primary` y "**Jun 8, 2026 · 12 min read**" Geist 13
    `$text-muted` — ⚠️ fecha CON año (en las cards era "Jun 8" sin año):
    extender/parametrizar la util `format-date` de la f6 (sin deps nuevas).
  - Der (gap 18): iconos lucide `bookmark`, `share`, `ellipsis` 20px
    `$text-secondary`. **Decisión:** en la f7 son decorativos —
    renderizarlos `aria-hidden` SIN interacción falsa (nada de botones
    muertos); la f11 los convierte en acciones reales.

### 2. Article Hero Image `Pwp73`

860×460, `$radius-xl`, clip, imagen = `cover_image` del post, DOBLE sombra
suave = `--shadow-featured` (ya definida en globals.css por la f6).

### 3. Article Body `f4XhV` — width 720, vertical, gap 28

- Párrafos: Inter **17** normal, lineHeight **1.7**, `$text-secondary`.
- **Formato real del seed (verificado):** `content` es texto plano con
  párrafos separados por línea en blanco (`\n\n`). NO hay markdown. →
  renderizar `content.split(/\n\n+/)` como `<p>`; nada de parser nuevo.
- El frame muestra además un Pull Quote (barra 4×104 radius-full
  `$accent-primary` + cita Playfair 25 itálica lh 1.45) y un Subheading
  (Playfair 28/700 lh 1.25): son contenido demo del diseño NO reproducible
  con el seed plano. **Desviación conocida y aceptada** — registrarla en la
  comparación visual (la acceptance pide "tipografía del diseño: Playfair
  títulos, Inter cuerpo", no ese contenido).

### 4. Article Foot `M364A6` — width 720, vertical, gap 32, padding-top 8

- Divider 1px `$border-subtle` width fill.
- Tag Row (gap 10): TagPills de TODOS los topics del post. **Decisión:**
  en la f7 NO son links (la f13 los enlaza a `/topic/[slug]`).
- **Author Bio Card `Dl9kl`**: `$radius-xl`, fill doble (`$surface-card` +
  paper-grain multiply), `--shadow-featured`, padding [28,32], gap 20,
  alignItems center: Avatar **64** + columna gap 6 (nombre Playfair 20/700 +
  bio del profile Inter 14 lh 1.55 `$text-secondary`, fill) + Button
  Secondary "Follow" (95×42). **Decisión:** Follow es visual en la f7 (la
  f12 lo menciona como "follow visual" también) — botón deshabilitado
  honesto con `title` (mismo patrón que Subscribe de la f6).

## More Stories — `CbUFS` (full-bleed)

Width fill, fill `$surface-card` (banda de color distinta al fondo),
vertical, gap 32, padding [40,120,96,120]:

- Head (space-between): "More stories like this" Playfair 30/700 +
  link "Browse all essays" Inter 15/500 `$accent-primary` + icono
  `arrow-right` 16 `$accent-primary` (gap 6). **Decisión:** `/topic/[slug]`
  no existe hasta la f13 → el link navega a `/#latest` (feed) por ahora,
  con el copy del diseño; la f13 lo apunta al topic. PROHIBIDO href roto o
  `#` muerto.
- More Row: 3 PostCards (componente de la f6, `width fill`).
  **Relacionados:** posts published que comparten el primer topic del post
  actual, excluyendo el actual, los 3 más recientes; si hay menos de 3,
  completar con los más recientes del feed (sin duplicar). Usa las queries
  EXISTENTES (`getTopicWithPosts`, `getFeedPosts` — lee sus firmas) y
  compón en la page; si de verdad hace falta una query nueva en
  `lib/queries/`, sigue el patrón de la f5 (un archivo por query + test de
  integración).

## Datos y rutas

- Ruta: `src/app/(main)/post/[slug]/page.tsx` (Server Component) con
  `getPostBySlug(supabase, slug)` (f5; devuelve `null` si no existe →
  `notFound()`). Tipo `PostDetail` exportado.
- Reading time: util `src/lib/reading-time.ts` de la f6 — REUTILIZAR (la
  acceptance "util pura con test unit" ya está cumplida por la f6; si le
  falta algo, extiende su test, no la dupliques).
- `generateMetadata` con el título del post (buena práctica App Router,
  barato) — opcional pero recomendado.
- 404: slug inexistente → `notFound()`; el diseño del 404 global es la f20
  (el default de Next vale por ahora).
- E2E (acceptance): desde `/`, click en el PostCard de un post → aterriza
  en `/post/[slug]` y ve el título; + slug inexistente responde 404 (status
  o texto). Patrón en `e2e/home.spec.ts`.

## Protocolo de fidelidad visual adaptado (sin MCP en subagentes)

1. Implementer: compara contra `b7LwnQ.jpeg` (Read) y registra en
   `progress/impl_article_reader.md` (incluye la desviación documentada del
   pull quote/subheading).
2. Reviewer: `pnpm dev` + `pnpm exec playwright screenshot --full-page
   --viewport-size=1440,900 http://localhost:3000/post/<slug-del-seed>
   progress/design-refs/review-f7-article-full.png` y compara sección a
   sección. Veredicto en `progress/review_article_reader.md`.
3. El leader compara al final contra `b7LwnQ` vía pencil.
