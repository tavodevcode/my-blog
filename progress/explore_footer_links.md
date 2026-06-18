# Exploración: cablear los enlaces inertes del footer (Help / Privacy / Terms / RSS)

> Scope read-only. Objetivo: entender el estado actual de Help, Privacy, Terms y
> RSS en el footer, qué páginas/rutas existen vs faltan, y qué infra ya hay para
> habilitarlas. NO se editó nada de `src/`.

## TL;DR para decidir

- **Estado actual**: los 4 (Help, Privacy, Terms, RSS) son **`<button type="button" disabled>`
  honestos** (no `<a href="#">`), con `title="<Label> is not available yet"`. Decisión
  deliberada documentada como **A-003** en el propio componente. El test los blinda
  como "botones deshabilitados honestos".
- **Páginas destino**: **NO existe** ninguna de `/help`, `/privacy`, `/terms` (ni
  variantes `/privacy-policy`, `/terms-of-service`, `/legal`). SÍ existe un molde de
  página estática perfecto: **`/about`** (`src/app/(main)/about/page.tsx`).
- **Infra RSS/feed**: **NO existe** ninguna ruta de feed (`feed.xml`, `rss`, `/feed`,
  `atom`). PERO el patrón para construirla ya está: route handlers
  (`src/app/auth/recovery/route.ts`), `sitemap.ts`/`robots.ts` como referencia de
  rutas derivadas, la query **`getFeedPosts`** (`src/lib/queries/get-feed-posts.ts`)
  para listar posts publicados, y el helper de URL base **`absoluteUrl` / `SITE_URL`**
  (`src/lib/site.ts`).
- **URL base**: `src/lib/site.ts` exporta `SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'`
  y `absoluteUrl(path)`. Es lo que ya usan sitemap y robots.

---

## 1. El componente Footer

**Path**: `src/components/layout/footer.tsx` (41 líneas, server component, sin `'use client'`).

**Montaje**: lo monta el layout del grupo `(main)`:
`src/app/(main)/layout.tsx:35` → `<Footer />` (import en línea 1). También aparece en
el layout `(editor)` (`src/app/(editor)/layout.tsx`) y en `not-found`. El footer NO
recibe props.

**Lista de TODOS los enlaces/acciones del footer y a dónde apuntan**:

| Elemento | Tipo actual | Destino | ¿Funciona? |
|---|---|---|---|
| Logo "gusblog" (marca) | `<span>` (texto, NO link) | — | No es navegable (es solo branding) |
| **Help** | `<button type="button" disabled>` | ninguno | ❌ inerte (a propósito) |
| **Privacy** | `<button type="button" disabled>` | ninguno | ❌ inerte (a propósito) |
| **Terms** | `<button type="button" disabled>` | ninguno | ❌ inerte (a propósito) |
| **RSS** | `<button type="button" disabled>` | ninguno | ❌ inerte (a propósito) |
| Copyright "© 2026 gusblog" | `<p>` (texto plano) | — | No navegable |

> Nota: el footer NO tiene columnas de navegación (no hay enlaces a /about, /authors,
> /topics aquí). Es una **única fila** `logo | links | copyright`. Los 4 labels son
> exactamente una **fila de "legal/utility links"** (Help/Privacy/Terms son legal/soporte;
> RSS es utility). No hay ningún `<a>`/`TransitionLink` real en el footer hoy.

**JSX EXACTO de los 4 enlaces (con su contexto)** — `src/components/layout/footer.tsx:9` y `:21-36`:

```tsx
// línea 9
const FOOTER_LINKS = ['Help', 'Privacy', 'Terms', 'RSS'] as const

// líneas 21-36
<nav aria-label='Footer'>
  <ul className='flex items-center gap-6'>
    {FOOTER_LINKS.map((label) => (
      <li key={label}>
        <button
          type='button'
          disabled
          title={`${label} is not available yet`}
          className='font-caption text-[13px] text-text-muted'
        >
          {label}
        </button>
      </li>
    ))}
  </ul>
</nav>
```

**Comentario A-003 del archivo (líneas 5-8)** — explica POR QUÉ están deshabilitados:

> "el diseño dibuja estos enlaces pero no existe destino real para ninguno (no hay
> páginas Help/Privacy/Terms ni feed RSS). En vez de href='#' (que mentía: navegaba
> al top), se renderizan como botones deshabilitados honestos —mismo patrón que
> Follow/Subscribe— con title explicativo."

**Test que los blinda**: `src/components/layout/footer.test.tsx:17-30`. Afirma:
`queryAllByRole('link')` → 0 (NO debe haber links), `getAllByRole('button')` →
`['Help','Privacy','Terms','RSS']`, todos `toBeDisabled()`, y
`title='Help is not available yet'`. **⚠️ Cablear los enlaces obligará a reescribir
este test** (de "0 links / 4 disabled buttons" a "N links reales").

---

## 2. ¿Existen páginas destino?

Rutas bajo `src/app/` (grupos `(auth)`, `(editor)`, `(main)`):

```
(auth): check-email, new-password, reset-password, signin, signup
(editor): write
(main): (home), about, author/[username], authors, dashboard, library,
        post/[slug], search, settings, styleguide, topic/[slug], topics
auth/recovery (route handler)
```

- `/help` → **NO existe**.
- `/privacy` (y `/privacy-policy`) → **NO existe**.
- `/terms` (y `/terms-of-service`) → **NO existe**.
- `/legal` → **NO existe**.

**Molde de página estática fiel al diseño**: **`src/app/(main)/about/page.tsx`**
(178 líneas). Es 100% estática (todo el copy hardcodeado), exporta `generateMetadata()`
con title/description, define `export default function AboutPage()` que devuelve
`<main id='main' tabIndex={-1}>` con secciones (`<header>`, `<section aria-label=...>`).
El Nav y el Footer NO los pone la página: los pone el layout `(main)`. Usa tokens del
design system (`text-text-primary`, `bg-surface-card`, `font-heading`, etc.) y el
patrón responsive `max-md:`. **Este es el molde exacto para crear `/help`, `/privacy`,
`/terms` como páginas estáticas** dentro de `src/app/(main)/`.

> Detalle de fidelidad: about referencia el frame Pencil `m30S7a`. Para Help/Privacy/
> Terms el leader tendrá que verificar si el diseño `.pen` tiene frames para esas
> páginas (no accesible desde aquí; el .pen está cifrado). Si no los hay, serían
> páginas de copy nuevo respetando los tokens/estructura de about.

---

## 3. RSS / feed

**No existe ninguna ruta de feed**: búsquedas de `rss`, `feed.xml`, `atom`, `/feed`,
`application/rss` no devolvieron rutas. (Las únicas coincidencias de "rss"/"feed" son
`account-settings-form.tsx` y el propio footer, y queries `get-*feed*` de la home, no
de un feed XML.)

**Patrón del repo para generar rutas XML/derivadas** (esto es lo que hay que imitar):

- **Route handler**: `src/app/auth/recovery/route.ts` — único `route.ts` del repo.
  Exporta `export async function GET(request: NextRequest): Promise<NextResponse>`,
  usa `createClient()` de `@/lib/supabase/server` y devuelve `NextResponse`. **Un
  `feed.xml/route.ts` seguiría esta forma** pero devolviendo
  `new Response(xml, { headers: { 'Content-Type': 'application/xml' } })`.

- **`src/app/sitemap.ts`** (49 líneas): `export default async function sitemap(): Promise<MetadataRoute.Sitemap>`.
  Crea `const supabase = await createClient()`, llama queries en `Promise.all`
  (`getSitemapPosts`, `getAuthorsDirectory`, `getTopics`), y mapea a URLs con
  **`absoluteUrl('/post/' + post.slug)`** + `lastModified: post.published_at`. Las
  rutas privadas se excluyen. **Es el espejo directo de lo que haría un feed.xml**
  (mismo supabase + misma query de posts + mismo `absoluteUrl`).

- **`src/app/robots.ts`** (18 líneas): `export default function robots(): MetadataRoute.Robots`.
  `allow: '/'`, `disallow: ['/write','/library','/dashboard','/settings']`,
  `sitemap: absoluteUrl('/sitemap.xml')`. Si se añade un feed convendría enlazarlo
  desde el `<head>` (metadata `alternates.types`) y/o mencionarlo.

**Query para alimentar el feed** — **`getFeedPosts`** en `src/lib/queries/get-feed-posts.ts`:

```ts
export async function getFeedPosts(
  supabase: TypedSupabaseClient,
  { limit = 20, offset = 0 }: FeedPageOptions = {}
)
// .from('posts').select(POST_SUMMARY_SELECT)
//   .eq('status','published').eq('visibility','public')
//   .lte('published_at', now()).is('archived_at', null)
//   .order('published_at', { ascending:false }).range(...)
```

**Campos que expone** (vía `POST_SUMMARY_SELECT` en `src/lib/queries/post-summary.ts`):
`id, title, slug, excerpt, content, cover_image, published_at`,
`author: profiles!posts_author_id_fkey (username, name, avatar_url)`,
`topics (name, slug)`. → Tiene **title, slug, excerpt, published_at, author.name** que
es justo lo que un `<item>` de RSS necesita. `content` también viaja (para reading-time
en cards). Tipo exportado: `FeedPost`.

> Alternativa: `getSitemapPosts` (`src/lib/queries/get-sitemap-posts.ts`) lista TODOS
> los posts published+public **sin límite de paginación** pero solo trae `slug` y
> `published_at`. Para un feed que muestra title/excerpt/author conviene `getFeedPosts`
> (quizá con un `limit` mayor, p. ej. 20-50 items, como es habitual en RSS), o una
> query nueva análoga sin paginación si se quiere el feed completo. El criterio de
> "qué post es público" (status published + visibility public + published_at<=now +
> archived_at null) es idéntico en ambas y debe respetarse en el feed.

**Helpers de description disponibles**: `src/lib/excerpt.ts` y `src/lib/reading-time.ts`
(por si el feed necesita derivar el `<description>` del excerpt/contenido).

**No hay helper de escaping XML** (no existe `escapeXml`/`CDATA`): habría que escapar
title/excerpt al construir el XML (riesgo de romper el feed con `&`, `<`, `>` en
títulos). Punto a vigilar en la implementación.

---

## 4. URL base del sitio

**`src/lib/site.ts`** (23 líneas):

```ts
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
export const SITE_NAME = 'gusblog'
export const SITE_DESCRIPTION = 'A quiet corner of the internet where writers share essays, field notes and small wonders.'
export function absoluteUrl(path: string): string { /* prefija SITE_URL, acepta URLs ya absolutas */ }
```

- **Env var**: `NEXT_PUBLIC_SITE_URL` (fallback `http://localhost:3000`).
- `SITE_URL` se usa también en `src/app/layout.tsx:25` (`metadataBase: new URL(SITE_URL)`).
- `absoluteUrl()` es lo que sitemap/robots usan para todas sus URLs absolutas →
  el feed debe usar `absoluteUrl('/post/'+slug)` para los `<link>` de cada item,
  `SITE_NAME`/`SITE_DESCRIPTION` para los metadatos del canal, y `absoluteUrl('/')`
  para el link del canal.

---

## Primitivos de navegación (para cablear Help/Privacy/Terms si se crean páginas)

- **`TransitionLink`** (`src/components/ui/transition-link.tsx`, `'use client'`): drop-in
  de `next/link` que envuelve la navegación en una View Transition. Es el primitivo de
  navegación interna del repo (lo usan top-nav, tab-bar, nav-link, post-card, etc.).
  Para enlaces internos del footer este sería el componente a usar.
- **`Button`** (`src/components/ui/button.tsx`) acepta `href` y, cuando lo recibe,
  navega vía `TransitionLink` con el mismo efecto crayon (`ButtonAsLinkProps`). El
  about CTA lo usa (`<Button href='/write'>`).
- ⚠️ **Cuidado server/client**: el Footer hoy es server component. `TransitionLink` es
  `'use client'`. Importar `TransitionLink` dentro de Footer es válido (un server
  component puede renderizar un client component), no fuerza `'use client'` en el footer.

---

## Resumen de qué falta para habilitar cada acción

| Acción | Qué falta | Esfuerzo / patrón |
|---|---|---|
| **Help** | crear `src/app/(main)/help/page.tsx` + cablear link en footer | molde `/about`; link con `TransitionLink` |
| **Privacy** | crear `src/app/(main)/privacy/page.tsx` + cablear link | idem |
| **Terms** | crear `src/app/(main)/terms/page.tsx` + cablear link | idem |
| **RSS** | crear `src/app/feed.xml/route.ts` (GET → XML) usando `getFeedPosts` + `absoluteUrl`/`SITE_NAME` + escaping XML; cablear link `<a href="/feed.xml">` (externo, abre el XML, NO TransitionLink) | patrón route handler + sitemap.ts |
| **(todos)** | reescribir `footer.test.tsx` (hoy exige 0 links / 4 disabled buttons) | actualizar a links reales |

> Decisión abierta para el leader: ¿se crean las 4 con contenido real, o solo algunas?
> El RSS es independiente de Help/Privacy/Terms (no necesita página, necesita route
> handler). Las 3 páginas legales necesitan copy — verificar si el diseño `.pen` las
> contempla (frames) o si es copy nuevo sobre el molde de about.
