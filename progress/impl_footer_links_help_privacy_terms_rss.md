# Impl — feature 55 `footer_links_help_privacy_terms_rss`

> Cablear los 4 controles inertes del footer (Help/Privacy/Terms/RSS, antes
> `<button disabled>` honestos, decisión A-003): crear 3 páginas reales
> (/help, /privacy, /terms) + feed RSS real (/feed.xml). Sin backend nuevo, sin
> cambios de esquema, sin dependencias nuevas. Estado: `in_progress` (la valida
> un reviewer; NO marcada `done`).

## Archivos creados

- `src/lib/xml.ts` — helper `escapeXml(value)`: escapa `& < > " '` (en ese
  orden; `&` primero para no re-escapar las entidades que generan los demás).
  No había helper de escaping en el repo.
- `src/lib/xml.test.ts` — unit del helper (5 casos: los 5 chars, el orden
  correcto, un título realista que rompería el feed, texto intacto, vacío).
- `src/app/feed.xml/route.ts` — Route Handler `GET` que genera **RSS 2.0**.
- `src/app/feed.xml/route.test.ts` — unit del handler (7 casos): Content-Type,
  Cache-Control, channel RSS 2.0, `<item>` por post (title/link/guid/description/
  pubDate/dc:creator), **escaping de `&` y `<`**, omisión de items sin
  `published_at`, excerpt null sin romper la description.
- `src/app/(main)/help/page.tsx` + `page.test.tsx` — Help (FAQ de uso).
- `src/app/(main)/privacy/page.tsx` + `page.test.tsx` — política de privacidad.
- `src/app/(main)/terms/page.tsx` + `page.test.tsx` — términos de servicio.

## Archivos editados

- `src/components/layout/footer.tsx` — reemplazados los 4 `<button disabled>`:
  Help/Privacy/Terms → `TransitionLink` a sus rutas; RSS → `<a href="/feed.xml"
  type="application/rss+xml">`. Eliminada la nota A-003 y los `title="… is not
  available yet"`. **Mismo estilo visual** (`font-caption text-[13px]
  text-text-muted`), misma estructura `<nav aria-label="Footer"><ul>` y mismo
  `gap-6`; sólo cambia el elemento (button→a).
- `src/components/layout/footer.test.tsx` — **reescrito**: antes blindaba "0
  links / 4 disabled buttons"; ahora afirma 0 botones, 4 links en orden con sus
  `href` (/help, /privacy, /terms, /feed.xml), las clases de estilo, y que RSS
  lleva `type=application/rss+xml` y ya no tiene `title`. Conservados los tests
  de landmark, logo y copyright.
- `src/app/sitemap.ts` — añadidas /help, /privacy, /terms como rutas estáticas
  (priority baja 0.3–0.4, `changeFrequency: yearly`). /feed.xml NO va en el
  sitemap (es un recurso, no una página).
- `src/app/layout.tsx` — `metadata.alternates.types['application/rss+xml'] =
  '/feed.xml'` para discoverability (Next emite el `<link rel="alternate">` en
  el `<head>` de todas las rutas). Ver decisión abajo.

## Decisiones de diseño

### Páginas /help /privacy /terms (idioma y contenido)
- **No hay frames Pencil para estas rutas** (confirmado en
  `progress/explore_footer_links.md`). Fidelidad = **consistencia con el molde
  de `/about`** + tokens del design system, NO un frame. Por eso no se ejecuta
  el protocolo visual MCP (no hay screenshot de referencia que comparar).
- **Idioma/registro**: inglés, tono literario y honesto, **igual que /about**
  (el resto del chrome y el copy estático del sitio están en inglés; el seed de
  posts está en español, pero el copy de producto es inglés). Reutilizo frases
  del ADN de /about ("be kind / comments are letters", "no pop-ups, no autoplay,
  nothing that blinks at you") para coherencia de voz.
- **Estructura** (molde /about): `<main id="main" tabIndex={-1}>` con `<header>`
  (kicker font-caption tracking + h1 font-heading 50px + intro font-body 17px) y
  una `<section aria-label=…>`. Mismos paddings/responsive (`px-[120px]`/`max-md:px-4`).
  - Help: tarjetas FAQ (`<article>` con `bg-surface-card`/`shadow-featured`/
    paper-grain, idéntico a las Value Cards de /about), h2 por pregunta.
  - Privacy/Terms: secciones de prosa (h2 + párrafos) con `<p>` de fecha
    "Last updated: June 2026". Contenido boilerplate genérico y honesto que el
    equipo (o su asesoría legal) puede ajustar; no promete funciones inexistentes.
- **Contenido = páginas estáticas**: todo el copy es hardcodeado (sin lib/queries),
  como /about. En el output de `pnpm build` aparecen como `ƒ` (Dynamic) **igual
  que /about** — no por su contenido sino porque el layout `(main)` lee cookies
  (`createClient()` para la sesión del nav). Es el comportamiento del molde, no
  una regresión: el contenido de la página es estático.

### Feed RSS (/feed.xml)
- **Route Handler** (`GET`) en `src/app/feed.xml/route.ts`, no metadata route:
  Next no tiene convención `feed.xml` nativa. Patrón de `auth/recovery/route.ts`
  (devuelve `Response`) + **espejo de `sitemap.ts`** (mismo `createClient()`,
  misma query de posts públicos, mismas URLs vía `absoluteUrl`).
- **Datos**: `getFeedPosts(supabase, { limit: 50 })` — mismos posts published+
  public+published_at<=now+no-archivados que el feed de la home y el sitemap.
  Limit 50 (típico de RSS; el default de la query es 20).
- **Estructura**: `<channel>` con title=SITE_NAME, link=SITE_URL,
  description=SITE_DESCRIPTION, `<language>en</language>` y `<atom:link rel="self">`.
  Cada `<item>`: title, link=`absoluteUrl('/post/'+slug)`, `<guid isPermaLink="true">`
  (= el link), description=excerpt, `<pubDate>` en **RFC-822** (`Date.toUTCString()`),
  y `<dc:creator>` con `author.name` (namespace Dublin Core declarado en `<rss>`).
- **Escaping**: TODO texto interpolado (title, link, description, creator, y los
  metadatos del canal) pasa por `escapeXml`. Verificado con un título
  `Tom & Jerry <best friends>` → `Tom &amp; Jerry &lt;best friends&gt;` (no rompe
  el XML). Las URLs también se escapan (un `&` en un slug no rompería el feed).
- **Nulls**: `published_at` y `excerpt` son `string | null` en el tipo. Un item
  sin `published_at` se omite (no hay `<item>` sin pubDate válido); un excerpt
  null produce `<description></description>` (válido).
- **Content-Type**: `application/rss+xml; charset=utf-8`.
- **Caché**: NO se fija `export const revalidate` (el repo no usa ninguno; el
  sitemap tampoco — al leer Supabase ya es dinámico). En su lugar, header
  `Cache-Control: public, max-age=3600, stale-while-revalidate=86400`: el CDN/
  navegador cachea el XML 1 h con revalidación en background, sin atar el render.
  Coherente con que el feed es contenido público derivado de posts publicados.

### Opcional: rel=alternate
- **Sí añadido** vía `metadata.alternates.types` en el root layout (forma
  idiomática de Next, mejor que un `<link>` manual en el `<head>`). Beneficio:
  lectores RSS y navegadores autodescubren el feed desde cualquier página. Coste
  nulo (no toca render). Por eso se incluye.

## Tests (todos verdes)

- `xml.test.ts` — 5 casos (escapeXml).
- `feed.xml/route.test.ts` — 7 casos (Content-Type, Cache-Control, channel,
  items, escaping `&`/`<`, item sin pubDate, excerpt null). Mockea `createClient`
  + `getFeedPosts` (patrón de `authors/page.test.tsx`).
- `help/page.test.tsx`, `privacy/page.test.tsx`, `terms/page.test.tsx` — 4 casos
  c/u (hero, `<main id=main tabIndex=-1>`, secciones/headings, generateMetadata).
- `footer.test.tsx` — reescrito, 5 casos (landmark, logo, 4 links con href + 0
  botones, RSS como recurso, copyright).
- Total nuevo: +5 test files, +25 tests (133→138 files, 808→833 tests unit).

## Verificación funcional real (más allá de los mocks)

Tras `pnpm db:reset`, con `pnpm dev` + Supabase local, `curl http://localhost:3000/feed.xml`:
- HTTP 200, `content-type: application/rss+xml; charset=utf-8`,
  `cache-control: public, max-age=3600, stale-while-revalidate=86400`.
- Channel correcto + **21 `<item>`** del seed (posts published en español, con
  acentos), cada uno con title/link absoluto/guid/description/pubDate RFC-822/
  dc:creator.
- `xmllint --noout` → **well-formed OK** (XML válido con el contenido real, no
  sólo con los mocks).

## Resultado de `./init.sh --full`

**VERDE a la primera** (exit 0), sin necesidad de re-correr por flakes:

```
5.  Tokens: Cero literales hex fuera de globals.css   [OK]
6.  Lint (neostandard)                                [OK]
7.  Typecheck (tsc --noEmit)                           [OK]
8.  Tests unitarios            138 files / 833 tests   [OK]
9.  Supabase local arriba                              [OK]
10. Tests de integración                               [OK]
11. Build de producción                                [OK]
12. E2E (playwright)                                   [OK]
```

(Los flakes de paralelismo conocidos —`mobile-extended.spec.ts:76`,
`engagement.spec.ts:25`, `dashboard.spec.ts:105`— no se dispararon en esta
corrida; el bloque 12 pasó limpio.)

## Acceptance (feature 55) — cobertura

1. Footer sin botones disabled; Help/Privacy/Terms con TransitionLink, RSS abre
   /feed.xml → ✅ (footer.tsx + footer.test.tsx).
2. /help /privacy /terms responden 200, estáticas, fieles al design system (cero
   hex), con generateMetadata y contenido boilerplate; montan nav+footer del
   layout (main) → ✅ (3 page.tsx + tests + build).
3. /feed.xml RSS 2.0 válido (Content-Type XML), posts de getFeedPosts, escaping
   de `&`/`<`, URLs vía absoluteUrl → ✅ (route.ts + route.test.ts + curl+xmllint).
4. footer.test.tsx reescrito afirma 4 links + href; /help /privacy /terms en
   sitemap → ✅ (footer.test.tsx + sitemap.ts).
5. Tests: RTL footer, unit escaping + handler, render de las 3 páginas;
   `./init.sh --full` verde → ✅.
6. Sin dependencias nuevas; sin cambios de esquema → ✅ (sólo src/, sin package.json
   ni supabase/migrations).

## Notas para el reviewer
- No hay frame Pencil para /help /privacy /terms → la fidelidad NO es contra un
  screenshot sino contra el molde /about + tokens. El protocolo visual MCP no
  aplica (no hay referencia que comparar). Si el reviewer quiere, puede comparar
  /help vs /about lado a lado para confirmar consistencia de hero/tipografía.
- El contenido de las 3 páginas es boilerplate honesto y editable por el usuario
  (lo pide el contrato); no pretende ser asesoramiento legal.
