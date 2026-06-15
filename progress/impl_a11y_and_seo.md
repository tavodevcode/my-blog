# Impl — feature 28 a11y_and_seo

Accesibilidad (skip-link, :focus-visible, gestión de foco al navegar) +
performance/SEO (generateMetadata enriquecida, JSON-LD Article, sitemap,
robots, audit de next/image). Cero dependencias nuevas, cero hex fuera de
globals.css.

## Bloque A — Accesibilidad

### 1. Skip-link → `<main id="main" tabIndex={-1}>`
- `src/app/layout.tsx`: `<a href='#main' class='skip-link'>Saltar al
  contenido</a>` como PRIMER hijo del `<body>`, antes del
  `TransitionRouterProvider`. Es el primer focusable real del documento.
- Estilo en `globals.css` (`.skip-link`): técnica clásica fuera de pantalla
  (`top: -64px`) → al `:focus` se ancla arriba-izquierda (`top: 8px`) y se
  vuelve visible. Tokens (surface-card, text-primary, radius-full,
  shadow-crayon, duration/ease-micro). Sin hex.
- **Dónde quedó el `<main id>`:** cada ruta renderiza su propio `<main>` (NO
  hay `<main>` en los layouts de grupo `(main)`/`(auth)`/`(editor)`, que solo
  envuelven en `<div>`/fragment). Por eso añadí `id='main' tabIndex={-1}` a
  CADA `<main>` de página/contenido para que `#main` sea un destino estable
  por ruta:
  - Pages: post/[slug], (home), about, search, styleguide, authors, settings,
    library, dashboard, write, signin, signup, reset-password, check-email,
    new-password.
  - Componentes de contenido streameado: author profile-content,
    topic-content.
  - Estados: not-found, error, y los skeletons/loading (home loading,
    profile-skeleton, topic-skeleton) — se mantienen como `<main aria-busy>`
    ya existentes + el id/tabindex.
  - Nunca coexisten dos `#main` (el skeleton se reemplaza por el contenido).

### 2. `:focus-visible` global
- `globals.css`: anillo `outline: 2px solid var(--color-accent-primary)` +
  `outline-offset: 2px` + `border-radius: var(--radius-md)`, SOLO en
  `:focus-visible` (no en clicks de ratón). El accent permanece claro en light
  y dark → buen contraste en ambos temas. No se elimina el outline sin
  reemplazo.
- `main:focus / main:focus-visible { outline: none }`: el `<main>` es destino
  de foco programático (skip-link y gestión de foco al navegar), no un
  control; no debe pintar el anillo.

### 3. Gestión de foco al navegar (en el provider de la f24)
- `src/components/providers/transition-router-provider.tsx`:
  - `didMountRef`: en el PRIMER render (carga inicial / SSR) NO se roba el
    foco — solo en navegaciones cliente posteriores.
  - En el `useEffect` sobre `usePathname()` (que ya resolvía la View
    Transition tras el commit), tras saltar el primer render se agenda un
    `requestAnimationFrame(focusNewPageHeading)` para que el `<main>`/`<h1>`
    del destino ya esté en el DOM (y termine la VT si la hubo) antes de
    enfocar. Cleanup con `cancelAnimationFrame`.
  - `focusNewPageHeading()`: enfoca el `<h1>` dentro de `#main` (o `#main` si
    no hay h1). **Detalle clave:** un `<h1>` no es focusable por defecto, así
    que se le inyecta `tabindex="-1"` si no lo tiene antes de `focus()`. Se
    usa `focus({ preventScroll: true })` para NO pelear con la restauración de
    scroll del router. La gestión de foco corre también con
    `prefers-reduced-motion: reduce` (el foco es accesibilidad, independiente
    del motion) y no interfiere con scroll restoration ni con la VT.

## Bloque B — Performance / SEO

### 4. `generateMetadata` por ruta dinámica
- Base: `src/lib/site.ts` (nuevo) — `SITE_URL`
  (`NEXT_PUBLIC_SITE_URL` ?? `http://localhost:3000`), `SITE_NAME`,
  `SITE_DESCRIPTION`, `absoluteUrl()`. `layout.tsx` añade
  `metadataBase: new URL(SITE_URL)` y `title.template = '%s — gusblog'`.
- `post/[slug]`: title (`{ absolute }` para no duplicar el sufijo del
  template), description=excerpt, canonical, OpenGraph (type=article, title,
  description, url, siteName, images=[cover absoluta], publishedTime,
  authors=[nombre]), Twitter `summary_large_image`.
- `author/[username]`: title/description (bio o fallback), canonical,
  OpenGraph type=profile, Twitter summary.
- `topic/[slug]`: title/description (description o fallback), canonical,
  OpenGraph type=website, Twitter summary.
- notFound: `{ title: { absolute: SITE_NAME } }` (metadata mínima, sin
  reventar).

### 5. JSON-LD Article en el post
- `src/lib/seo/article-json-ld.ts` (nuevo): util pura tipada
  `buildArticleJsonLd()` → subconjunto tipado de schema.org/Article
  (headline, description, image, datePublished, author Person+url, publisher,
  mainEntityOfPage). Omite claves null. URLs absolutas vía `absoluteUrl`.
- `src/components/seo/json-ld.tsx` (nuevo): renderiza
  `<script type="application/ld+json">` serializando con `JSON.stringify` y
  escapando `<` a `<` (no puede cerrar el tag e inyectar markup). Es la
  práctica recomendada para JSON-LD en React.
- La page del post monta `<JsonLd data={buildArticleJsonLd(...)} />`.

### 6. sitemap.ts + robots.ts
- `src/app/sitemap.ts` (`MetadataRoute.Sitemap`): home (priority 1) + rutas
  estáticas públicas (/about, /authors) + posts published (nueva query
  `getSitemapPosts`, lastModified=published_at) + autores
  (`getAuthorsDirectory`) + topics (`getTopics`). Rutas privadas NO incluidas.
- `src/app/robots.ts` (`MetadataRoute.Robots`): `allow: '/'`,
  `disallow: ['/write','/library','/dashboard','/settings']`, `sitemap`
  absoluto.
- Nueva query `src/lib/queries/get-sitemap-posts.ts`: todos los slugs
  published sin el límite de paginación del feed.

### 7. next/image audit
- `FeaturedStoryCard` gana prop `priority?: boolean` (default false), pasada a
  la `<Image>` de portada. Home la usa con `priority` (hero LCP
  above-the-fold); en Topic Page queda false. El resto de portadas ya tenían
  `sizes` correctos y el hero del post ya tenía `priority` (features 6/7).
- Prefetch: la navegación interna sigue usando `TransitionLink` (wrapper de
  next/link), que conserva el prefetch por defecto. No se desactivó en ningún
  punto.

## Archivos

Nuevos:
- `src/lib/site.ts` (+ `site.test.ts`)
- `src/lib/seo/article-json-ld.ts` (+ `.test.ts`)
- `src/components/seo/json-ld.tsx` (+ `.test.tsx`)
- `src/lib/queries/get-sitemap-posts.ts` (+ `.int.test.ts`)
- `src/app/sitemap.ts`
- `src/app/robots.ts`
- `e2e/a11y-seo.spec.ts`

Modificados:
- `src/app/layout.tsx` (skip-link, metadataBase, title template).
- `src/app/globals.css` (.skip-link, :focus-visible, main:focus reset).
- `src/components/providers/transition-router-provider.tsx` (gestión de foco)
  + `.test.tsx` (3 tests nuevos: no roba foco inicial, foco al h1, foco al
  main sin h1).
- `src/app/(main)/post/[slug]/page.tsx` (metadata OG/twitter/JSON-LD + main id).
- `src/app/(main)/author/[username]/page.tsx` (metadata).
- `src/app/(main)/topic/[slug]/page.tsx` (metadata) + `page.test.tsx`
  (actualizado al nuevo shape).
- `src/components/ui/featured-story-card.tsx` (prop priority) +
  `src/app/(main)/(home)/page.tsx` (priority en el hero).
- 22 `<main>` con `id='main' tabIndex={-1}` (pages, content, states,
  skeletons).

## Verificación

- `./init.sh` → verde (cero hex fuera de globals.css, lint, typecheck,
  583 unit / 110 files; eran 571/107 → +12 tests).
- `./init.sh --full` → verde de punta a punta: supabase up, integración,
  build de producción OK, **E2E Playwright verdes** (84 passed, 20 skips
  cross-project por diseño) en desktop-1440 y mobile-390.
- E2E `e2e/a11y-seo.spec.ts`: (a) skip-link al tabular lleva el foco a `#main`;
  (b) tras navegar por un Link el foco queda en el `<h1>` del destino;
  (c) `/sitemap.xml` y `/robots.txt` responden 200 (sitemap con `/post/`,
  robots con Sitemap + Disallow /write); (d) el HTML SSR de un post contiene
  `og:type=article`, `og:title` y el bloque `application/ld+json` con
  `"@type":"Article"`.
- `package.json` / `pnpm-lock.yaml` sin cambios → cero dependencias nuevas.

### Bug encontrado y corregido durante la verificación
El primer `--full` falló el test de foco al h1: un `<h1>` no es focusable sin
`tabindex`, así que `focus()` no surtía efecto en las páginas reales (el unit
test pasaba porque el h1 de prueba ya tenía tabindex). Solución: el provider
inyecta `tabindex="-1"` al h1 destino si no lo tiene antes de enfocar. Las
otras 3 caídas de ese primer run (dashboard/library/reset-password) fueron
flakiness de paralelismo (5 workers + flujos de auth); pasan deterministas en
re-run aislado y en el `--full` final.

## Qué falta para el audit a11y externo (lo hará el leader)
- No se añadió axe/jest-axe (restricción de la feature: cero deps nuevas; el
  audit formal lo corre el leader con un agente/herramienta externa).
- Recomendado para ese audit: pasar axe sobre Home, post, author, topic,
  search (empty), 404 y las pantallas auth, en light y dark, sin violaciones
  serias/críticas; verificar contraste del anillo `:focus-visible` y de los
  estados de foco movido; verificar landmarks/headings con la herramienta.
- Lo cubierto aquí por construcción: un único `<main>` con id estable por
  ruta, skip-link funcional, foco visible consistente, foco gestionado al
  navegar sin robarlo en la carga inicial, OG/JSON-LD/sitemap/robots.

NO marcar `done` — pendiente de reviewer.

---

## Fixes a11y (pase 2) — audit formal `A11Y_REPORT.md`

Decisión del usuario: corregir TODO a WCAG AA ahora, preservando la fidelidad
al diseño Pencil mediante tokens auxiliares accesibles (sin tocar los 16 tokens
originales del `.pen`). Se corrigieron las **5 críticas (Level A)** y las
**7 serias (Level AA)** del reporte, más M-001/M-003 quedan como no-fallos
confirmados (ver abajo). Objetivo: re-audit axe → PASS (cero serious/critical).

### Token auxiliar nuevo: `--color-accent-text`

Único cambio de tokens, en `src/app/globals.css` (mismo patrón que
`--color-text-on-light` de la f27). Los 16 tokens del `.pen` quedan intactos;
`--color-accent-primary` (#d4916e) se RESERVA para superficies/decoración.

| Tema | Valor | vs surface-primary | vs surface-card | Requisito | Resultado |
|------|-------|--------------------|-----------------|-----------|-----------|
| light | `#955534` | **4.91:1** | **5.38:1** | ≥4.5 (texto) / ≥3 (large·UI) | PASS texto normal en ambas superficies |
| dark | `#d4916e` (= accent-primary, que en dark ya pasa) | **6.83:1** | **6.21:1** | ≥4.5 | PASS |

`#955534` es la familia terracota del accent oscurecida lo justo: conserva la
identidad cálida y supera AA-texto-normal sobre las dos superficies claras
principales. En dark se redefine al tono de marca (que sobre fondo oscuro ya
cumple). Cálculo de ratios con script propio (fórmula WCAG relative luminance).

### Críticas (Level A)

- **A-001 (avatares con `alt=''`)** → `alt={author.name}` en `post-card`,
  `post-article` (byline 44 + bio 64), `featured-story-card`,
  `author-directory-card`, `author-result-card` y `author-profile-header`. El
  avatar pasa a ser un retrato no decorativo con nombre accesible.
- **A-002 (share/ellipsis aria-hidden)** → en `post-article` (byline desktop +
  M Article Bar) ahora son `<button type='button' disabled aria-label='Share
  (not available yet)' title=...>` y equivalente para More options. Afordancia
  honesta y accesible a teclado/AT (mismo patrón que Follow/Subscribe). El icono
  interior es `aria-hidden`.
- **A-003 (footer `href='#'`)** → no existen rutas reales Help/Privacy/Terms/RSS
  (revisado `src/app/(main)/`: solo `/about` y `/authors` existirían). Se
  renderizan como `<button disabled title='X is not available yet'>` (footer
  sigue Server Component), eliminando el scroll-al-top engañoso.
- **A-004 (dialog sin focus trap ni aria-modal)** → hook nuevo
  `src/lib/a11y/use-dialog-focus-trap.ts` (cero deps): al abrir guarda el
  disparador, mueve foco al primer focusable del diálogo, atrapa Tab/Shift+Tab
  entre los focusables, Escape llama `onClose`, y al cerrar/desmontar devuelve
  el foco al disparador. Cableado en `CoverImagePicker` y `AvatarPicker` con
  `aria-modal='true'`.
- **A-005 (placeholder del header de perfil aria-hidden vacío)** → monograma
  visible con la inicial del nombre, `role='img'` + `aria-label="{name}, sin
  foto de perfil"`, sin `aria-hidden`. Conserva el `view-transition-name` del
  shared element (f25). Contraste text-primary/surface-secondary 9.46 light /
  10.14 dark.

### Serias (Level AA)

- **AA-001 (anillo `:focus-visible` 2.2–2.4:1 en light)** → `outline: 2px solid
  var(--color-text-primary)` (≥14:1 sobre superficies en light #1a1a1a y dark
  #f1e8dd) + `box-shadow: 0 0 0 2px var(--color-surface-primary)` como hueco.
  Visible en ambos temas, ≥3:1 holgado.
- **AA-002 (`text-accent-primary` como texto legible)** → `text-accent-text` en:
  kicker "ERROR 404" (`not-found`), números del bloque About, link "Browse
  all…" (`post/[slug]`), "Forgot your password?" (`signin-form`), "Back to sign
  in" (`auth-back-link`), delta de `stat-card`. Decoración (sparkles, squiggle
  del nav, toggles bookmark/clap, logo, iconos aria-hidden) sigue en
  accent-primary.
- **AA-003 (TabBar activo 2.42:1)** → estado activo `text-accent-text`
  (5.38:1 sobre surface-card ≥3:1).
- **AA-004 (inputs sin `aria-required` ni indicador visible)** → `AuthTextField`
  añade `aria-required` y un asterisco visible `aria-hidden` (posición
  **absoluta** a la derecha, desplazado a la izquierda del eye toggle cuando hay
  `trailing`, para NO restar ancho al input fluido de los frames mobile —
  verificado por el E2E de layout 390px). El nombre accesible del campo NO se
  ensucia con "(required)".
- **AA-005 (dialogs sin `aria-modal`)** → cubierto con A-004.
- **AA-007 (label estático "Show password")** → dinámico
  `aria-label={visible ? 'Hide password' : 'Show password'}` en
  `auth-password-field` y, por consistencia, en `settings-password-field`.

### Moderate/Minor

- **M-001** (text-muted sobre surface-secondary 2.90:1): confirmado no-fallo —
  las stat lines van sobre `bg-surface-card` (4.96:1). Sin cambio.
- **M-003** (label UPPERCASE en settings): nota AAA, sin fallo AA. Sin cambio.
- **M-004** (`role='menu'` sin navegación por flechas): fuera del alcance
  serious/critical; el reporte lo marca opcional. Sin cambio.

### Tests (RTL/E2E) añadidos o actualizados

- Avatar con nombre: `post-card`, `post-article` (2 retratos),
  `featured-story-card`, `author-directory-card`, `author-result-card`.
- Botones-icono con aria-label + disabled: `post-article` (share/ellipsis ×2 en
  byline y barra mobile; recuentos de botones actualizados 5→9, barra 2→4).
- Footer: Help/Privacy/Terms/RSS como botones deshabilitados (no links).
- `aria-required` + asterisco aria-hidden: `auth-text-field` (+ caso sin
  required).
- aria-modal + foco inicial + focus trap + Escape/retorno de foco:
  `cover-image-picker`, `avatar-picker`, y test unitario del hook
  `use-dialog-focus-trap`.
- Label dinámico show/hide: `auth-password-field`.
- Token accent-text: `not-found`, `about/page`, `stat-card`, `tab-bar`,
  `auth-back-link`.
- Monograma accesible del header: `author-profile-header`.
- E2E nuevo en `e2e/a11y-seo.spec.ts`: el dialog del cover atrapa el foco con
  teclado (12 Tabs no escapan), Escape cierra y devuelve foco al disparador
  (desktop; mobile lo salta porque el editor usa sidebar solo-desktop).

### Archivos tocados (pase 2)

Nuevos:
- `src/lib/a11y/use-dialog-focus-trap.ts` (+ `.test.tsx`)

Modificados (código):
- `src/app/globals.css` (token `--color-accent-text` light+dark; anillo
  `:focus-visible` a text-primary + box-shadow).
- `src/components/ui/post-card.tsx`, `post-article.tsx`,
  `featured-story-card.tsx`, `author-directory-card.tsx`,
  `author-result-card.tsx`, `author-profile-header.tsx` (alt + monograma).
- `src/components/ui/cover-image-picker.tsx`, `avatar-picker.tsx`
  (aria-modal + hook focus trap).
- `src/components/ui/auth-text-field.tsx` (aria-required + asterisco),
  `auth-password-field.tsx`, `settings-password-field.tsx` (label dinámico).
- `src/components/ui/signin-form.tsx`, `auth-back-link.tsx`, `stat-card.tsx`,
  `src/components/layout/tab-bar.tsx`, `src/components/layout/footer.tsx`,
  `src/app/not-found.tsx`, `src/app/(main)/about/page.tsx`,
  `src/app/(main)/post/[slug]/page.tsx` (token accent-text / footer botones).

Modificados (tests): los `.test.tsx`/`.test.ts` correspondientes + el E2E.

### Verificación (pase 2)

- `./init.sh` → **verde**: cero hex fuera de globals.css, lint (neostandard),
  typecheck estricto, **597 unit / 111 files** (eran 583/110, +14).
- `./init.sh --full` → supabase up, integración verde, **build de producción
  OK**. E2E: con `--workers=2` **85 passed / 21 skipped / 0 failed** (incluye el
  nuevo focus-trap del cover y todo mobile/auth/settings/write). Con el default
  de 5 workers caen 2-3 flujos de auth/navegación por contención de paralelismo
  (flakiness ya documentada en la f28); todos pasan **deterministas en re-run
  aislado** (`--workers=1`). Dark-mode E2E 6/6 verde (anillo y token nuevos no
  regresan dark).
- `package.json` / `pnpm-lock.yaml` sin cambios → **cero dependencias nuevas**.
- Feature 28 permanece `in_progress` (el re-audit con axe y el reviewer deciden
  el cierre).

---

## Fix puntual (pase 3) — AA-NEW-001 resuelto

Re-audit del pase 2 dejó VERDICT: FAIL por UNA violación AA preexistente.

- **AA-NEW-001** (`src/components/ui/clap-button.tsx`): el estado activo
  "clapped" usaba `text-accent-primary` (#d4916e) como ÚNICO diferenciador
  visual del estado → 2.20:1 sobre surface-primary en light, por debajo del
  ≥3:1 que exige WCAG 1.4.11 para estados de componentes UI. (A diferencia de
  BookmarkButton, que además cambia fill/forma, aquí el color era el único
  affordance.)
- **Corrección:** estado clapped pasa a `text-accent-text` (token auxiliar
  accesible ya creado en el pase 2, sin tocar los 16 tokens del `.pen` ni añadir
  hex fuera de globals.css). Ratios del estado activo:
  | Tema | accent-text | vs surface-primary | vs surface-card | ≥3:1 |
  |------|-------------|--------------------|-----------------|------|
  | light | #955534 | 4.91:1 | 5.38:1 | PASS |
  | dark | #d4916e | 6.83:1 | 6.21:1 | PASS |
  Ambos temas ≥3:1 holgado (de hecho ≥4.5:1 → también AA-texto-normal).
- Affordance no-cromático: el botón ya conserva `aria-pressed` para AT; el
  cambio mínimo (contraste del color) cumple el requisito sin tocar el layout
  del byline.
- **Tests RTL actualizados:** `clap-button.test.tsx` (estado clapped →
  `text-accent-text`, + assertion `not.toHaveClass('text-accent-primary')`) y
  `post-article.test.tsx` (byline pressed → `text-accent-text`).
- **Verificación:** `./init.sh` verde — cero hex fuera de globals.css, lint,
  typecheck, **597 unit / 111 files** (sin regresiones). Cero deps nuevas.
- Feature 28 sigue `in_progress`.
