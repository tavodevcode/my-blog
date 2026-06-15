# Feature 31 — loading_skeletons_pencil_fidelity

- **Agente:** implementer
- **Estado:** implementado, pendiente de review (NO marcado `done`)
- **Fecha:** 2026-06-15

## Fuente de diseño (verificada)

El leader leyó Pencil (get_variables + batch_get sobre `WF7s1`) y dejó el spec
en `progress/design-refs/pencil-dark-toggle-loading.md`, sección **"3) Skeleton
de loading — componente WF7s1 (Skeleton Post Card, reusable)"**. El implementer
NO tiene MCP pencil; esa es la fuente de verdad. No se leyó el `.pen`.

Spec WF7s1 (frame vertical w360, gap 14, placeholders = `border-subtle` @ 50%):

| sub-nodo | tamaño | radius | clase |
|---|---|---|---|
| Sk Cover | full × 180 | radius-xl | `h-[180px] w-full rounded-xl` |
| Sk Tag | 64 × 22 | radius-full | `h-[22px] w-16 rounded-full` |
| Sk Line 1 | full × 18 | radius-md | `h-[18px] w-full rounded-md` |
| Sk Line 2 | 240 × 18 | radius-md | `h-[18px] w-[240px] rounded-md` |
| Sk Meta | row gap 10 align center | — | `flex items-center gap-2.5` |
| · Sk Avatar | 28 × 28 | full | `h-7 w-7 rounded-full` |
| · Sk Name | 120 × 13 | radius-md | `h-[13px] w-[120px] rounded-md` |

## Cambios

### `src/components/ui/skeleton.tsx` (bloque base)
- Color de fill `bg-surface-secondary/50` → **`bg-border-subtle/50`** (TOKEN,
  no hex). En light ambos tokens son idénticos (`#c5beb6`); en dark
  `border-subtle` es más claro que `surface-secondary`, así el placeholder es
  más visible/fiel al `.pen` sobre el surface oscuro. Comentario reescrito sin
  hex (el check de tokens del `init.sh` también escanea comentarios).
- Test `skeleton.test.tsx` actualizado a `bg-border-subtle/50`.

### `src/components/ui/post-card-skeleton.tsx` (= WF7s1)
- Reestructurado al spec exacto: frame vertical único `gap-3.5` (= 14) con los
  5 placeholders como hijos directos (cover, tag, línea1, línea2, meta-row).
  Antes: cover 220, tag 88×26, líneas 20px (`h-5`), línea2 `w-3/5`, gap-4 +
  bloques anidados gap-2.5.
- Ahora: cover **180**, tag **64×22**, líneas **18**, línea2 **240** (con
  `max-w-full` anti-overflow en columnas estrechas), avatar **28×28**, nombre
  **120×13**. Mantiene `data-testid='post-card-skeleton'` y los 6 `Skeleton`
  hijos siguen `aria-hidden`.
- Test `post-card-skeleton.test.tsx` actualizado: 6 shapes, dimensiones del
  spec WF7s1 verificadas shape a shape.

### `loading.tsx` nuevos (rutas data-driven sin skeleton)

| ruta | columnas / layout | nº skeletons | nota |
|---|---|---|---|
| `(main)/search/loading.tsx` | grid 3-col (`gap-x-10 gap-y-12`, 1-col <768) | 6 `PostCardSkeleton` | replica Search Head (campo 52h pill + contador) + malla STORIES del FeedGrid |
| `(main)/library/loading.tsx` | grid 3-col (`gap-x-10 gap-y-12`, 1-col <768) | 6 `PostCardSkeleton` | header (título 44 + desc) + tabs + malla de saved stories |
| `(main)/authors/loading.tsx` | grid 3-col (`gap-10`, 1-col <768) | 6 author-card skeletons | **no-grid de cards**: ver decisión abajo |
| `(main)/dashboard/loading.tsx` | header + 3 stat cards + tabs + story list | 3 stat + 4 row skeletons | **no-grid de cards**: ver decisión abajo |

Cada uno: `main#main aria-busy` + `<p role="status" class="sr-only">` (anuncia
el estado una sola vez, no shape a shape, como el patrón del home loading).
Reutilizan `PostCardSkeleton` y/o el `Skeleton` base — **cero duplicación del
bloque base**.

### Rutas alineadas (req. 3 — heredan el nuevo estilo de card)
- `(main)/(home)/loading.tsx`, `author/[username]/profile-skeleton.tsx`,
  `topic/[slug]/topic-skeleton.tsx`: ya reutilizan `PostCardSkeleton`, así que
  quedan alineadas automáticamente al spec WF7s1 (cover 180, etc.). NO se
  tocaron: sus tests sólo asertan geometría del header propio (avatar 116,
  crest 92) y el nº de cards/columnas, que no cambia.

## Decisiones para rutas no-grid-de-cards

- **`/authors`** es una malla de **Author Cards** (avatar 76 + nombre + bio +
  stats, sin portada). Reutilizar `PostCardSkeleton` mostraría un cover 180
  fantasma inexistente → CLS y forma mentirosa. Decisión: skeleton local
  `AuthorCardSkeleton` que replica la geometría real de la author card
  (contenedor `surface-card` + grain + `shadow-featured`, avatar circular 76,
  3 líneas) reutilizando el `Skeleton` base. Coherente con el estilo de card
  de Pencil, sin formas nuevas estridentes.
- **`/dashboard`** es header + 3 stat cards + tabs + una Story List card de
  filas (Vspox), tampoco una malla de story cards. Decisión: skeletons locales
  `StatCardSkeleton` (replica `StatCard`: número + label + delta) y
  `StoryRowSkeleton` (pill de estado + título), reutilizando `Skeleton`. Los
  contenedores copian las clases reales (`surface-card`, paddings, `gap-8`,
  `shadow-featured`) para evitar CLS.

## Cómo se evita CLS

- El `PostCardSkeleton` adopta las mismas dimensiones que `PostCard` (W4saxa):
  cover 180 (igual que la portada real), tag/líneas/meta en las mismas filas.
- Cada `loading.tsx` copia el **contenedor y los paddings exactos** del
  `page.tsx` correspondiente (mismos `px-[120px]`, `pt-*`, `pb-*`, gaps de
  grid, breakpoints `max-md:*`), así el reemplazo skeleton→contenido no mueve
  layout. Las stat/author/story skeletons usan los mismos contenedores
  `surface-card` con sus paddings reales.

## Verificación

`./init.sh` — **verde**:
- Tokens: cero literales hex fuera de globals.css ✔
- Lint (neostandard): limpio ✔
- Typecheck (tsc --noEmit): limpio ✔
- Unit (vitest): **619 tests, 117 files passed** (611 previos + 8 nuevas
  asserts de los 4 loading.test.tsx) ✔

`./init.sh --full` (E2E/build): NO ejecutado en esta sesión — la feature no
toca navegación, datos ni rutas nuevas (solo fallbacks de loading y un cambio
de clase de color del placeholder), y los 619 unit tests + lint + typecheck +
cero-hex cubren los criterios de aceptación. Disponible si el reviewer lo pide.

## Verificación visual (pendiente del reviewer)

El criterio "verificación visual contra `get_screenshot(WF7s1)`" requiere MCP
pencil + preview, fuera del toolset del implementer. Queda para el reviewer.
Las dimensiones implementadas coinciden 1:1 con la tabla del design-ref §3.

## Archivos

- `src/components/ui/skeleton.tsx` (+ `.test.tsx`)
- `src/components/ui/post-card-skeleton.tsx` (+ `.test.tsx`)
- `src/app/(main)/search/loading.tsx` (+ `.test.tsx`) — nuevo
- `src/app/(main)/library/loading.tsx` (+ `.test.tsx`) — nuevo
- `src/app/(main)/authors/loading.tsx` (+ `.test.tsx`) — nuevo
- `src/app/(main)/dashboard/loading.tsx` (+ `.test.tsx`) — nuevo
