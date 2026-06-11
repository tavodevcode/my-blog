# Impl — Feature 6: home_feed

> Implementer, 2026-06-11. Fuente de diseño: `progress/explore_home_feed.md`
> + refs `progress/design-refs/{W4saxa.png, yKEKm.png, OCTnb.jpeg, eqcW9.png}`
> (sin MCP pencil en esta sesión, según protocolo del leader).

## Archivos

### Nuevos

| Archivo | Qué es |
|---|---|
| `src/lib/reading-time.ts` (+ `.test.ts`) | Util pura: `readingTimeMinutes` (220 wpm, mínimo 1) y `readingTimeLabel` ("6 min read"). La f7 la reutiliza. |
| `src/lib/format-date.ts` (+ `.test.ts`) | `formatPostDate`: Intl.DateTimeFormat en-US (`Jun 4`), timeZone UTC para determinismo. Sin deps nuevas. |
| `src/components/ui/post-card.tsx` (+ `.test.tsx`) | PostCard fiel a W4saxa: cover 220/radius-xl con fallback `surface-secondary`, TagPill del topic, título Playfair 24/700 lh 1.2, excerpt Inter 14 lh 1.55, meta Avatar 28 + autor Geist 13/500 + dot 3px + "Jun 4 · 6 min read". Recibe el post por props (interface estructural propia, sin acoplar ui/ a Supabase), cero fetching. |
| `src/components/ui/feed-grid.tsx` (+ `.test.tsx`) | Client leaf del Post Grid: 3 columnas gap 40/48, 6 posts visibles iniciales; "Show more stories" (Button secondary) expande client-side los posts YA cargados de 6 en 6 y no se renderiza cuando no queda nada — sin paginación falsa. |
| `src/components/ui/newsletter-form.tsx` (+ `.test.tsx`) | Client leaf del form de newsletter: input email real 320×43 blanco + outline crayon (misma geometry que el Search Pill del nav, stroke 1.3) con `<label>` sr-only; Subscribe `disabled` + `title` explicativo y `preventDefault` (evita el submit implícito con Enter). No-op honesto, cero fake success. |
| `e2e/home.spec.ts` | Smoke E2E: `/` responde, h1 del hero visible, ≥3 `<article>` y ≥3 links `a[href^="/post/"]`. Sustituye a `e2e/smoke.spec.ts` (borrado: comprobaba el placeholder del bootstrap). |

### Modificados

| Archivo | Cambio |
|---|---|
| `src/app/(main)/page.tsx` (+ test reescrito) | Home real (Server Component): Hero (yKEKm) + Featured (rGUkQ/OCTnb) + Feed (N2N2N: tabs presentacionales + FeedGrid) + Newsletter (eqcW9). Datos: `Promise.all` de `getFeaturedPosts(supabase, 1)` y `getFeedPosts(supabase)` con `createClient` de `lib/supabase/server`. Nav/Footer los pone el layout (main) de la f3. |
| `src/components/ui/tag-pill.tsx` (+ test) | Prop `tone?: 'default' \| 'featured'` (map de clases, mismo patrón que el `href` del Button de la f3): featured = fill `accent-primary`, texto sigue `text-primary` como en OCTnb. Sin duplicar el componente. |
| `src/lib/queries/post-summary.ts` | `content` añadido a `POST_SUMMARY_SELECT`: las cards muestran tiempo de lectura y no hay campo precalculado en la DB. No cambia ningún assert de los int tests (verificado: `pnpm test:int` verde). |
| `src/app/globals.css` | `--shadow-featured` (doble sombra suave de OCTnb: `0 2 4 #00000008` + `0 12 32 #0000000f`) dentro de `@theme` — único archivo donde se permiten hex. |
| `src/app/(main)/styleguide/page.tsx` (+ test) | Showcase del TagPill ampliado con el tone `featured`. |

## Decisiones (siguiendo las ya tomadas en el explore)

1. **CTAs del hero**: "Start reading" → ancla `#latest` (el feed lleva
   `id='latest'`); "Become a writer" → `/signup` (ruta del grupo auth, f8).
   Nada inventado.
2. **Tabs del feed**: presentacionales. "Latest" texto Geist 14/600 con
   subrayado 2px `accent-primary`; "Popular/Following/Audio" texto plano
   muted con subrayado transparente (alineación) + rule `border-subtle`
   fill-width. Sin botones que no hacen nada (el page.test lo verifica:
   ni button ni link para los inactivos).
3. **Show more stories**: expand client-side de lo ya cargado (límite
   default de `getFeedPosts` = 20; seed = 21 published). El botón
   desaparece al agotar los posts. Sin paginación de servidor (fuera del
   acceptance de la f6).
4. **Newsletter**: visual. Input real con label accesible; Subscribe
   `disabled` con `title='Subscriptions are not available yet'` +
   `preventDefault` en el form. Doble cinturón: ni click ni Enter pueden
   fingir un envío.
5. **PostCard → link**: stretched link en el título (`after:inset-0` sobre
   `<article class='relative'>`): card entera clickable, UN solo link con
   nombre accesible = título, sin links anidados (el autor no es link en
   este diseño). El test RTL asegura `getAllByRole('link')` == 1.
6. **`content` en el shape de listados**: necesario para el tiempo de
   lectura. Preferido frente a duplicar selects o tocar la DB (f4 done);
   documentado en el propio `post-summary.ts`.
7. **Featured sin posts**: si `getFeaturedPosts` devuelve vacío, la sección
   no se renderiza (test cubierto). El feed no excluye el destacado (el
   acceptance pide el feed completo ordenado por `published_at` desc).
8. **Hero/Mail plates**: imágenes del explore (`generated-1781130702708/
   1781130700460/1781133764458/1781133765031.png`), rotaciones ±2°, combo
   crayon reutilizando `border-crayon` + `shadow-crayon` existentes (cero
   hex nuevos fuera de globals.css).

## Verificación

### `./init.sh` (rápido) — VERDE

```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
 Test Files  15 passed (15)
      Tests  78 passed (78)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

### Niveles 3 y 4 (stack local arriba)

- `pnpm test:int` → **12 files / 47 tests verdes** (el cambio de
  `POST_SUMMARY_SELECT` no rompe nada).
- `pnpm e2e` → **2 passed** (`e2e/home.spec.ts` en desktop-1440 y
  mobile-390).

## Fidelidad visual (protocolo adaptado del explore)

Captura real: `pnpm dev` + `playwright screenshot --full-page
--viewport-size=1440,900` → `progress/design-refs/impl-f6-home-full.png`.
Comparación sección a sección contra los refs:

| Sección | Ref | Resultado |
|---|---|---|
| Hero | `yKEKm.png` | ✅ Kicker pill accent-secondary con sparkles, título Playfair 58/700 en 2 líneas ("Stories worth slowing / down for", mismo quiebre), sub Inter 17 a 480px, botones primary/secondary con crayon, trust con feather accent-primary, ilustraciones 220×260 rotadas ∓2° con stroke+sombra crayon. |
| Featured | `OCTnb.jpeg` | ✅ Card radius-xl con grain multiply y doble sombra suave; imagen 560×414 izquierda; pills "Featured" (accent-primary) + topic; título Playfair 36; excerpt Inter 16; meta Avatar 32 + dot + "fecha · min read"; "Read the story" secondary. Texto/imagen difieren (vienen del seed: "Esquinas"), composición idéntica. |
| Post Card | `W4saxa.png` | ✅ Cover 220 radius-xl, TagPill, título Playfair 24, excerpt Inter 14, meta 28px avatar + Geist 13 + dot + "Jun 1 · 1 min read". Grid 3×2 con gap 40/48 y "Show more stories" centrado debajo (hay 21 posts → botón visible y funcional). |
| Newsletter | `eqcW9.png` | ✅ Card accent-secondary + grain + stroke/sombra crayon; mail plates 200×215 rotadas; kicker "THE SUNDAY LETTER" sobre surface-card; título Playfair 32; input blanco con outline crayon + Subscribe; trust line; 4 sparkles decorativos absolutos. |

Desviaciones conocidas (no atribuibles a la f6):

- Algunas covers del seed traen un damero "de transparencia" pintado en el
  propio PNG (visible en 2-3 cards). Es el asset de la f4, no el fallback
  del PostCard (que es `surface-secondary` y se cubre con test).
- El punto flotante en el borde izquierdo de la captura es el indicador de
  Next.js dev tools, no parte de la página.

## Pendiente para el reviewer

- `./init.sh --full` + captura propia (`review-f6-home-full.png`) y
  veredicto en `progress/review_home_feed.md`.
- La comparación final contra el frame completo `ogQAa` la hace el leader
  vía `pencil get_screenshot` (los subagentes no tienen el MCP).
