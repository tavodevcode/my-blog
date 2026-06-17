# Implementación — Feature 49 `home_feed_tabs`

> Home: pestañas Latest/Popular/Following funcionales (SSR vía searchParam) +
> quitar Audio. Depende de la f48 (follows). Sigue en `in_progress` (la cierra
> el reviewer).

## Resumen

Las tabs de la sección del feed del home eran `<span>` inertes (solo "Latest"
alimentaba el feed). Ahora son **enlaces server-rendered por `?feed=`** con tres
feeds reales (Latest por fecha, Popular por claps, Following por autores
seguidos), el tab activo marcado, y la pestaña **Audio eliminada**. Following
sin sesión y sin follows muestran empty states del lenguaje del diseño.

## Cómo se hicieron las tabs (searchParam SSR)

Mismo molde que las tabs del dashboard (`?tab=`, f46): server-rendered,
`TransitionLink` + `aria-current="page"` + subrayado `bg-accent-primary` en el
activo (idéntico dibujo al "Latest" activo de la f6).

- **`src/lib/feed-tab.ts`** — `FeedTab = 'latest' | 'popular' | 'following'` +
  `parseFeedTab(raw)` (default `latest`; ignora valores desconocidos como
  `audio`; toma el primer valor si llega `string[]`). Molde de `parseDashboardTab`.
- **`src/components/ui/feed-tabs.tsx`** — componente `FeedTabs({ active })`:
  `nav[aria-label="Feed tabs"]` con 3 `TabLink` (`/`, `/?feed=popular`,
  `/?feed=following`). El activo lleva `aria-current="page"` + `font-semibold` +
  underline accent. **Sin Audio.** Reemplaza el `FeedTabs` local inerte de la f6.
- **`src/app/(main)/(home)/page.tsx`** (reescrito el `HomePage`):
  - `searchParams: Promise<{ feed?: string | string[] }>` → `parseFeedTab` (`:213-219`).
  - `supabase.auth.getUser()` → `viewerId` para Following (`:221-222`). No añade
    un round-trip nuevo: el home ya resolvía `getBookmarkedPostIds`, que también
    hace `getUser` (cacheado por request en el cliente SSR).
  - `resolveFeed(supabase, tab, viewerId)` (`:168-186`) elige la query y devuelve
    `{ posts, emptyState? }`. Se ejecuta en paralelo con `getFeaturedPosts` (`:224-227`).
  - La sección renderiza `<FeedTabs active={activeTab} />` (`:247`) y, según
    `emptyState`, el `FeedGrid` o el `FollowingEmptyState` (`:248-250`).
  - El featured se sigue excluyendo del grid en TODOS los tabs (no duplica card
    ni colisiona el `view-transition-name`, f25). `id='latest'` se mantiene
    (ancla del hero "Start reading" y selector `#latest` de otros E2E).

El `aria-label` de la `<section>` pasó de `"Latest stories"` a `"Stories"`
(ahora muestra el feed del tab activo, no solo Latest).

## Queries nuevas (archivo:línea) y sus filtros

Las dos respetan los **3 filtros de listado público idénticos a `getFeedPosts`/
`getFeaturedPosts`**: `visibility='public'` (f40), `published_at <= now()` (f41),
`archived_at IS NULL` (f46). No se reinventa el filtrado: es el mismo criterio.

- **Popular** → `src/lib/queries/get-popular-posts.ts` (`getPopularPosts`,
  `:16-44`). Molde de `getFeaturedPosts`: `select('${POST_SUMMARY_SELECT}, claps (count)')`
  + los 3 filtros (`.eq status/visibility`, `.lte published_at`, `.is archived_at null`),
  suma `clapTotal` en memoria y ordena **por claps desc** (empate → más reciente).
  Devuelve el mismo shape de card que `getFeedPosts` (descarta `clapTotal` antes
  de retornar: la `PostCard` no lo muestra), para encajar tal cual en `FeedGrid`.
- **Following** → `src/lib/queries/get-following-feed-posts.ts`
  (`getFollowingFeedPosts`, `:21-42`). Resuelve **`getFollowingAuthorIds(viewerId)`
  de la f48**; si está vacío (anon o sin follows) devuelve `[]` sin tocar la DB.
  Si hay ids: `select(POST_SUMMARY_SELECT)` + los 3 filtros + `.in('author_id', ids)`
  + `order('published_at', desc)`. La page decide el empty/anon state sobre el `[]`.

## Following: manejo anon / sin follows

`resolveFeed` (`page.tsx:176-183`) distingue:
- **anon** (`viewerId === null`) → `{ posts: [], emptyState: { variant: 'anon' } }`
  (no llama a la query).
- **logueado sin posts de seguidos** → `{ posts: [], emptyState: { variant: 'no-follows' } }`.

`FollowingEmptyState` (`page.tsx:189-211`) **reusa el componente `EmptyState`**
(`src/components/ui/empty-state.tsx`), cuyo propio docstring lo identifica como el
*EMPTY — FOLLOWING FEED* del frame System States `R13FeO` (card surface-card,
círculo accent-secondary + icono, título Playfair, texto Inter, acción). No se
inventó un componente nuevo. Dos copys, mismo lenguaje visual:
- anon: icono `Users`, "Stories from authors you follow" + Button **"Sign in"** → `/signin`.
- sin follows: icono `UserPlus`, "Nobody here yet" + Button secondary **"Find writers"** → `/authors`.

## Eliminación de Audio

El antiguo `FeedTabs`/`INACTIVE_TABS = ['Popular','Following','Audio']` de
`page.tsx` se borró entero. `FeedTabs` solo conoce Latest/Popular/Following.
`parseFeedTab('audio')` cae a `latest`. No queda ningún literal "Audio" en el
home (verificado por test RTL + E2E).

## Tests

**Unit / RTL (corren con `pnpm test:unit`):**
- `src/lib/feed-tab.test.ts` — `parseFeedTab` (popular/following, default latest,
  desconocido→latest, `string[]`).
- `src/components/ui/feed-tabs.test.tsx` — tabs como enlaces con su `?feed=`,
  **Audio ausente**, activo por param (`aria-current` + `font-semibold`).
- `src/app/(main)/(home)/page.test.tsx` (actualizado) — mock de `auth.getUser`,
  `searchParams`; casos: Latest default, `?feed=popular` usa `getPopularPosts`
  (no `getFeedPosts`) y marca Popular, `?feed=following` logueado usa
  `getFollowingFeedPosts(_, viewerId)`, **Following anon → prompt Sign in** (sin
  llamar la query), **Following logueado sin follows → "Find writers"**, Audio no
  renderizada.
- Total unit: **774 passed (131 files)** — antes 762/129 (+12 tests, +2 files).

**Integración (`pnpm test:int`, stack local real):**
- `src/lib/queries/get-popular-posts.int.test.ts` (3): orden por claps desc
  (ranking recalculado de las tablas, anti-flaky como `get-featured-posts.int`),
  shape de listado, y **excluye unlisted / programado a futuro / archivado**
  (owner desechable inserta los 3 controles vía su sesión, RLS respetada).
- `src/lib/queries/get-following-feed-posts.int.test.ts` (5): solo posts del autor
  seguido (no del no seguido), **respeta los 3 filtros** del seguido, shape + orden
  desc, anon → `[]`, sin-follows → `[]`. Tres usuarios desechables (follower +
  seguido + extraño) + `followAuthor` de la f48; cascade en afterAll.
- Los 8 int nuevos: **PASS** (`vitest run --config vitest.int.config.ts ...` → 8 passed).

**E2E (`e2e/home.spec.ts`, ambos viewports):**
- `las pestañas del feed cambian el contenido vía ?feed= (anon)`: Audio ausente,
  Latest activo por defecto, click Popular → URL `?feed=popular` + Popular activo
  + cards visibles, click Following → prompt Sign in (CTA `/signin`).
- `el feed Following muestra las stories del autor que sigo (logueado)`: signup →
  Following empty "Nobody here yet" → seguir a `mayalinde` → Following muestra
  stories y desaparece el empty.
- Smoke f6 original intacto. Los 3 tests × 2 projects → PASS.

## Resultado de `./init.sh --full`

Bloques 1–11 **VERDE**: entorno, package manager, arnés, feature_list (49, 1
in_progress), **cero hex fuera de globals.css**, lint, typecheck, **unit 774
(131 files)**, supabase local, **int verde**, **build de producción OK**.

Bloque 12 (E2E): en el run de `--full` salieron 2 fallos **flaky/ajenos**:
`engagement.spec.ts:25` (f11) y `dashboard.spec.ts:105` (f46), ambos con
`Test timeout of 30000ms exceeded` en un `page.goto('/')` — síntoma de
contención de recursos en el arranque del run completo (compilación on-demand del
primer `next dev` con muchos workers), **no fallo de aserción ni de mi feature**.
- Re-corridos en aislamiento: **PASS** (engagement 4.6s, dashboard 5.1s).
- Suite E2E completa re-ejecutada después: **119 passed, 31 skipped, 0 failed**
  (incluye mis 3 tests del home × 2 viewports y los 2 flaky anteriores ya verdes).

No toqué `engagement.spec.ts` ni `dashboard.spec.ts`. El `#latest article` del
E2E de dashboard sigue funcionando (mantuve `id='latest'`). Los fallos ajenos
conocidos que el leader marcó como no-bloqueantes (`a11y-seo.spec.ts:21`,
`mobile-extended.spec.ts:76`) pasaron en el run limpio.

## Fidelidad visual (light + dark, 1440×900)

Capturas en `progress/design-refs/`:
- `impl-f49-latest-{light,dark}.png` — tab Latest activo (underline accent), feed.
- `impl-f49-popular-{light,dark}.png` — tab Popular activo, feed reordenado por claps.
- `impl-f49-following-anon-{light,dark}.png` — empty state anon (EmptyState R13FeO,
  círculo accent-secondary + icono Users, Playfair/Inter, Button "Sign in").
- `impl-f49-following-logged-{light,dark}.png` — Following con stories del seguido.

Verificado contra el frame Home `ogQAa` (`progress/design-refs/impl-f6-home-full.png`,
f6) y el estilo del tab "Latest" original: la fila de tabs conserva el dibujo
(caption sm, underline 2px accent en el activo, rule que rellena). En dark, tabs
y empty state usan tokens (surface/accent), sin hex roto. Composición fiel; los
covers grises de algunas cards son datos del seed mutados por runs E2E previos
(no afecta layout/tipografía/color).

## Restricciones cumplidas

- **Cero hex** fuera de `globals.css` (init.sh OK + grep explícito en archivos nuevos).
- **Solo pnpm**.
- **Ningún componente importa `@supabase/supabase-js` directo** (grep OK).
- No se rompió el home (f6), ni los filtros f40/f41/f46, ni el sistema de follows
  de la f48 (lo consume vía `getFollowingAuthorIds`).

## Archivos

Nuevos:
- `src/lib/feed-tab.ts` + `src/lib/feed-tab.test.ts`
- `src/components/ui/feed-tabs.tsx` + `src/components/ui/feed-tabs.test.tsx`
- `src/lib/queries/get-popular-posts.ts` + `src/lib/queries/get-popular-posts.int.test.ts`
- `src/lib/queries/get-following-feed-posts.ts` + `src/lib/queries/get-following-feed-posts.int.test.ts`

Modificados:
- `src/app/(main)/(home)/page.tsx` (tabs SSR, resolveFeed, FollowingEmptyState, Audio fuera)
- `src/app/(main)/(home)/page.test.tsx` (searchParams + auth.getUser + casos de tabs/empty)
- `e2e/home.spec.ts` (navegación entre tabs + Following anon/logueado)
- `feature_list.json` (f49 → in_progress)
