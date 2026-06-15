# impl — feature 34 `topics_index_page`

## Problema
El link "Topics" del nav apunta a `/topics` (plural), que no existía (solo
`/topic/[slug]`) → 404. Faltaba la página índice. No hay frame Pencil para un
índice de topics.

## Query (capa lib)
Nueva `src/lib/queries/get-topics-directory.ts` → `getTopicsDirectory()`:
- TODOS los topics con su conteo de posts published embebido
  (`topics ... posts(count)` filtrando `status=published`), mismo patrón de
  conteo embebido que `getTopTopics` / `getAuthorsDirectory`.
- A diferencia de `getTopTopics`, **no** filtra topics con 0 posts: el índice
  los muestra todos (una sección vacía sigue siendo válida).
- Orden: `stories` desc con desempate alfabético por nombre (mismo criterio que
  el directorio de autores; orden determinista).
- Tipada con `database.types.ts` (vía `TypedSupabaseClient`); expone
  `DirectoryTopic { id, name, slug, description, stories }`.
- Int test `get-topics-directory.int.test.ts` (5 casos): lista todos los topics
  del seed, `stories` = conteo real published (verificado con query
  independiente vía `post_topics!inner`), drafts no cuentan, orden, campos.

## Página (capa app)
`src/app/(main)/topics/page.tsx` (Server Component):
- Header al estilo de `/authors` (J27HlC): kicker `THE THREADS`, título Playfair
  54 "Topics", descripción centrada w520 y línea de stats reales
  `N topics · N stories` (oculta a <768px como en /authors).
- `<section aria-label='All topics'>` con `grid grid-cols-3 gap-10`
  (`max-md:grid-cols-1`), una `TopicDirectoryCard` por topic.
- `export function generateMetadata()` → title/description de la página.
- Datos reales del seed vía `getTopicsDirectory`; el Nav (Topics activo) y el
  Footer los aporta `(main)/layout.tsx`.

## Card (capa ui)
`src/components/ui/topic-directory-card.tsx` (puro): mismos tokens y recursos
que la Author Card del directorio para encajar visualmente sin inventar un
lenguaje nuevo (no hay frame):
- `surface-card` + `paper-grain` (bg-blend-multiply), `rounded-xl`,
  `shadow-featured`, microinteracciones `motion-card-rise motion-hover-lift`
  (f26).
- `TagPill` (sin `href`, como badge) reutilizado del sistema mostrando
  `N stories`; chevron decorativo a la derecha como afordancia.
- Nombre del topic = `h2` Playfair 22 con **stretched link** (`TransitionLink`,
  no `next/link` crudo) a `/topic/[slug]` (`after:absolute after:inset-0`),
  mismo patrón de navegación de card que la Author Card.
- Descripción `line-clamp-2` (omitida si `null` o vacía).
- Test `topic-directory-card.test.tsx` (9 casos): microinteracciones, stretched
  link → `/topic/[slug]`, badge stories (plural/singular/cero), descripción
  line-clamp y omisión, chevron.

## Decisión de diseño (sin frame Pencil)
No hay frame para un índice de topics. En vez de imaginar uno, **se replica el
patrón ya validado de `/authors` (J27HlC)**: misma estructura de header
(kicker + título + descripción + stats) y mismo lenguaje de card (surface-card +
grain + radius-xl + shadow-featured + grid 3-col). El `TagPill` del sistema
etiqueta el topic con su conteo. Así el índice es consistente con el resto del
producto y con los tokens oficiales, cero hex nuevo. Copy del kicker
`THE THREADS` y de la descripción en el tono literario de la marca (precedente:
`THE PEOPLE` / descripción de /authors).

## Estado activo del nav
**Sin cambios**: `NAV_ITEMS` ya define
`{ label: 'Topics', href: '/topics', sectionPrefix: '/topic/' }` y la función
`isActive` activa el link en `/topics` (exacto) y en `/topic/[slug]` (prefijo),
tanto en `TopNav` como en `MobileNav`. Los tests del nav ya cubrían ambos casos
(`top-nav.test.tsx`: `['/topics','Topics']` y `['/topic/poesia','Topics']`). El
E2E nuevo lo re-verifica (aria-current en /topics y /topic/essays).

## Sitemap
`src/app/sitemap.ts`: añadido `/topics` a `staticRoutes`
(`priority 0.6, weekly`, junto a `/authors`). Los `/topic/[slug]` dinámicos ya
estaban.

## Loading (opcional, sin CLS)
`src/app/(main)/topics/loading.tsx`: skeleton fiel a la geometría de la topic
card (badge + nombre + 2 líneas), reutilizando el bloque base `Skeleton`
(placeholders `border-subtle@50%`), header y grid 3-col idénticos a la page para
no introducir CLS. Test `loading.test.tsx` (role status + aria-busy + grid de 6
cards sin `post-card-skeleton`).

## Restricciones cumplidas
- Solo pnpm. Cero dependencias nuevas.
- Cero hex fuera de `globals.css` (check de init.sh verde).
- TS estricto, neostandard (sin semicolons, comillas simples, 2 espacios).
- 4 capas: query en lib, page compone, card en ui.
- Responsive (desktop 1440 grid 3-col / mobile 390 grid 1-col).
- No se rompió ningún unit test existente.

## Verificación
- `./init.sh` (rápido) **verde**: entorno, package manager, cero hex, lint,
  typecheck, **644 unit tests** (122 files) — +16 sobre los 628 previos.
- `pnpm test:int get-topics-directory.int.test.ts` (stack local) **verde**: 5/5.
- `./init.sh --full` con el stack local arriba:
  - Cero hex, lint, typecheck, 644 unit ✓
  - Supabase local ✓; tests de integración ✓; build de producción ✓
  - E2E: **mi suite `e2e/topics.spec.ts` 5 passed + 1 skip** (mobile-only del
    estado activo), tanto en desktop-1440 como mobile-390:
    - nav Topics → `/topics` (200, no 404) → card → `/topic/essays` ✓
    - Topics activo en `/topics` y en `/topic/essays` ✓
    - `/sitemap.xml` contiene `/topics` ✓
  - **1 fallo NO relacionado**: `e2e/a11y-seo.spec.ts:21` "tras navegar por un
    Link, el foco queda en el <h1>" (feature 28). Navega `/` → `/authors`
    (jamás toca `/topics`) y depende del handoff de foco
    `requestAnimationFrame` + View Transition. **Flaky pre-existente**:
    aislado pasa 1/3 ejecuciones sin tocar nada de f34. No es una regresión de
    esta feature.

## Archivos
- Nuevos: `src/lib/queries/get-topics-directory.ts` (+ `.int.test.ts`),
  `src/components/ui/topic-directory-card.tsx` (+ `.test.tsx`),
  `src/app/(main)/topics/page.tsx` (+ `page.test.tsx`),
  `src/app/(main)/topics/loading.tsx` (+ `loading.test.tsx`),
  `e2e/topics.spec.ts`.
- Modificados: `src/app/sitemap.ts` (+ `/topics`), `feature_list.json`
  (34 → in_progress), `progress/current.md`.
- Nav: sin cambios (la lógica de activo ya era correcta).

## Veredicto
Implementación completa y verificada. `./init.sh` verde; `--full` verde salvo un
flaky pre-existente ajeno a f34. Pendiente del veredicto del reviewer (NO marcada
`done`).
