# Informe de implementación — Feature 20: states_404 (404 y System States)

- **Fecha:** 2026-06-12
- **Agente:** implementer
- **Frames de referencia:** `iDUxR` (404 Not Found) y `R13FeO` (System States)
- **Estado:** implementación completa, `./init.sh` verde, pendiente de reviewer

## Archivos creados

### Componentes ui (puros, sin fetching)

| Archivo | Qué es |
|---|---|
| `src/components/ui/skeleton.tsx` (+ test) | Bloque base del skeleton (LOADING — SKELETON de R13FeO): `bg-surface-secondary/50` + `animate-pulse`, decorativo (`aria-hidden`), radio siempre vía `className`. |
| `src/components/ui/post-card-skeleton.tsx` (+ test) | Story card fantasma con las proporciones de `PostCard` (W4saxa): cover 220 `rounded-xl`, tag pill `rounded-full`, 2 líneas, fila meta avatar 28 + línea. |
| `src/components/ui/empty-state.tsx` (+ test) | Empty global (EMPTY — FOLLOWING FEED de R13FeO): card `surface-card` `rounded-xl`, círculo `accent-secondary` con icono (telescopio por defecto), título Playfair 28, texto Inter 15, acción opcional por children. `headingLevel` h1/h2. |

### Boundaries y loading

| Archivo | Qué es |
|---|---|
| `src/app/not-found.tsx` (+ test) | 404 raíz fiel a iDUxR. Async: lee la sesión (patrón del layout (main)) y monta él mismo TopNav + Footer (el boundary raíz vive fuera del grupo (main)). Ilustración del erizo (`generated-1781143385295.png`, 390×330, -1.5°, combo crayon), kicker `ERROR 404` accent-primary, h1 Playfair 48 "This page wandered off", texto w440, CTAs **Back home → /** (primary) y **Search stories → /search** (secondary), 4 sparkles decorativos. `metadata.title` propio. |
| `src/app/error.tsx` (+ test) | Error boundary raíz (`'use client'`). Compuesto con `EmptyState` (icono CircleAlert, h1) + **Try again** (llama `reset()`) + **Back home → /**. Nunca muestra el mensaje del error real (test lo cubre); `console.error` en `useEffect` para observabilidad (patrón oficial Next). Sin TopNav: el boundary es client y no puede leer sesión server-side — antes ninguna nav que una nav mentirosa. |
| `src/app/(main)/loading.tsx` (+ test) | Skeleton del feed (Home) y fallback global del grupo (main): grid 3 col gap 40/48 (las medidas reales de `FeedGrid`) con 6 `PostCardSkeleton`. `role="status"` sr-only + `aria-busy`. |
| `src/app/(main)/author/[username]/loading.tsx` (+ test) | Skeleton del perfil: avatar circular 116, líneas de nombre/bio/stats centradas, grid 2 col de cards + bloque sidebar 332 (geometría real de la f12). |
| `src/app/(main)/topic/[slug]/loading.tsx` (+ test) | Skeleton del topic: crest 92 `rounded-xl`, kicker/título/descripción centrados, grid 3 col (geometría real de la f13). |

No se modificó ningún archivo existente de `src/`.

## Decisiones de diseño

1. **El 404 monta su propio chrome.** `not-found.tsx` raíz cubre tanto URLs sin
   match como los `notFound()` de slug/username, pero renderiza fuera del
   layout (main); para ser fiel a iDUxR (que muestra el TopNav) lee la sesión
   server-side igual que el layout y compone TopNav + Footer.
2. **`Skeleton` sin radio por defecto.** Bug real detectado en la verificación
   visual: un `rounded-md` base competía con los overrides `rounded-full` /
   `rounded-xl` y ganaba el que cayera después en el CSS generado de Tailwind
   (el avatar salía cuadrado). El radio ahora viaja siempre en `className`;
   hay test que fija esa invariante.
3. **`EmptyState` como componente global** (lo pide el acceptance de R13FeO) y
   se usa ya en `error.tsx` — no queda como código muerto. Los toasts y el
   botón loading del frame R13FeO quedan fuera: el acceptance de la f20 pide
   loading/error/empty; los toasts pertenecen a flujos de otras features.
4. **error.tsx sin frame dedicado:** R13FeO solo define toasts de error, no
   una pantalla. Se compuso con el lenguaje del frame (card de estado, crayon
   buttons, Playfair/Inter) usando solo tokens.
5. **Accesibilidad de los skeletons:** shapes `aria-hidden`, un único
   `role="status"` sr-only por loading + `aria-busy` en el `<main>`.
6. **Cero hex nuevos**; todo con tokens (`surface-secondary/50` para las
   shapes, `accent-primary` para el kicker, etc.). Validado por init.sh §5.

## Desviación de protocolo (documentada)

- Las herramientas MCP `pencil` y `Claude Preview` **no están disponibles en
  esta sesión de implementer** (verificado: `get_editor_state` → "No such
  tool"). Fuente de diseño usada: las referencias exportadas por el líder
  desde los frames reales (`progress/design-refs/iDUxR.jpeg` y `R13FeO.jpeg`),
  previstas para este caso. Capturas reales tomadas con Playwright
  (chromium del arnés e2e) a 1440×900 contra el dev server del worktree
  (puerto 3000, ya levantado). El reviewer puede repetir la comparación con
  los frames vivos si tiene el MCP.

## Verificación

### ./init.sh — VERDE

```
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes — Test Files 93 passed (93), Tests 470 passed (470)
[OK] Entorno listo. Puedes empezar a trabajar.
```

(Antes de la feature: 85 archivos / 447 tests → ahora 93 / 470: +8 archivos,
+23 tests, todos los criterios de acceptance cubiertos por test.)

### Fidelidad visual (1440×900, dev server real)

| Captura | Contra | Veredicto |
|---|---|---|
| `progress/design-refs/impl-f20-404.png` | `iDUxR.jpeg` | ✅ Composición idéntica: nav, plate del erizo rotado con crayon, kicker ERROR 404 (accent-primary, tracking), Playfair 48, copy w440, Back home primary + Search stories secondary, sparkles. Diferencias esperadas: nav anónima (la ref tiene sesión iniciada; depende de datos) y badge dev de Next abajo-izquierda (artefacto de `pnpm dev`). |
| `progress/design-refs/impl-f20-loading-feed.png` | `R13FeO.jpeg` (LOADING — SKELETON) | ✅ Mismas shapes (cover/pill/líneas/avatar+línea), fill beige translúcido, grid real del feed. |
| `progress/design-refs/impl-f20-loading-topic.png` | R13FeO + geometría f13 | ✅ Crest 92 + líneas centradas + grid 3 col. |
| `progress/design-refs/impl-f20-loading-author.png` | R13FeO + geometría f12 | ✅ Avatar circular 116 + líneas + 2 col + sidebar. Capturada vía soft-navigation (/authors → perfil) para aislar el fallback del segmento. |

Nota de captura: en hard-navigation el `textContent` del body incluye los
fallbacks aún ocultos en templates del streaming de React; la espera de la
captura del autor se hizo sobre navegación client-side para garantizar que lo
visible era el skeleton correcto (no afecta al código de la app, solo al
método de captura).

### Criterios de aceptación

1. ✅ Ruta inexistente → 404 del diseño con CTA a Home (verificado vivo:
   `GET /this-page-does-not-exist` → HTTP 404 con "This page wandered off").
2. ✅ `loading.tsx` con skeletons en feed/perfil/topic + `error.tsx` raíz
   estilizado (tests unitarios de los 5 archivos).
3. ✅ Verificación visual contra iDUxR y R13FeO (tabla anterior); `./init.sh`
   verde.

## Pendiente para el reviewer

- Veredicto de fidelidad visual en `progress/review_states_404.md`.
- `./init.sh --full` si se considera flujo de usuario.
- No se marcó `done` en `feature_list.json` (lo hace el líder tras el review).

## Corrección post-review

**Fecha:** 2026-06-12 · **Defecto:** BLOQUEANTE de `progress/review_states_404.md`

### Causa raíz

Un `loading.tsx` de segmento crea un boundary de Suspense por encima del
`page.tsx`: Next hace flush inmediato del shell + skeleton con **HTTP 200**
y, cuando el `notFound()` de la page se evalúa durante el streaming, ya no
puede cambiar el status → soft-404. Afectaba a `/author/[username]` y
`/topic/[slug]` (loading propio) y a `/post/[slug]` (arrastrado por el
`loading.tsx` a nivel de grupo `(main)`). 6 e2e rojos (los 3 contratos de
404 × 2 viewports).

### Solución elegida

Invertir el orden: **existencia antes del primer flush, streaming solo del
contenido pesado** (la dirección sugerida por el reviewer):

1. **Home:** `(main)/page.tsx` + `(main)/loading.tsx` (y sus tests) se
   movieron al route group **`(main)/(home)/`**. El skeleton del feed queda
   scoped SOLO a `/` (la home no tiene `notFound()`, ahí el streaming con
   200 es correcto) y deja de cubrir `/post/[slug]`, `/about`, `/search`…
   (esto resuelve también el MENOR §1 del review). Sin cambios en el código
   de la page.
2. **`/author/[username]`:** sin `loading.tsx`. La page resuelve la
   existencia con `getAuthorByUsername` (query ligera ya existente) y llama
   `notFound()` en el body — sin boundary por encima no hay flush previo →
   **HTTP 404 real**. El contenido pesado (posts + stats + bookmarks) vive
   en `profile-content.tsx` (Server Component async) dentro de
   `<Suspense fallback={<AuthorProfileSkeleton/>}>`; el skeleton
   (`profile-skeleton.tsx`) es byte a byte el del antiguo `loading.tsx`
   (fidelidad R13FeO aprobada intacta).
3. **`/topic/[slug]`:** ídem con la nueva query ligera
   **`lib/queries/get-topic-by-slug.ts`** (existencia + metadata, sin
   posts; `generateMetadata` también pasa a usarla). El contenido pesado
   (`getTopicWithPosts` + claps + bookmarks) streamea en
   `topic-content.tsx` dentro de `<Suspense fallback={<TopicSkeleton/>}>`
   (`topic-skeleton.tsx`, shapes idénticas al antiguo loading).
4. `/post/[slug]` no necesita cambios: al desaparecer el fallback del grupo
   vuelve al render bufferizado pre-f20 (`notFound()` → 404 honesto).

### Archivos tocados en la corrección

| Cambio | Archivos |
|---|---|
| Movidos (route group home) | `(main)/page.tsx` → `(main)/(home)/page.tsx` (+ test), `(main)/loading.tsx` → `(main)/(home)/loading.tsx` (+ test, componente renombrado `HomeLoading`) |
| Reescritos | `author/[username]/page.tsx`, `topic/[slug]/page.tsx` (existencia + Suspense) |
| Nuevos | `author/[username]/profile-content.tsx` (+ test), `profile-skeleton.tsx` (+ test), `topic/[slug]/topic-content.tsx` (+ test), `topic-skeleton.tsx` (+ test), `lib/queries/get-topic-by-slug.ts` (+ int test) |
| Eliminados | `author/[username]/loading.tsx` (+ test), `topic/[slug]/loading.tsx` (+ test) |
| Tests adaptados | `topic/[slug]/page.test.tsx` (los tests de render migran a `topic-content.test.tsx`; la page valida 404-antes-del-flush y wiring del Suspense), nuevo `author/[username]/page.test.tsx` (mismo contrato) |

Los tests de las pages no renderizan el `<Suspense>` con hijo async (RTL no
soporta Server Components async anidados): validan el contrato del árbol
devuelto — `notFound()` lanzado en el body con entidad inexistente y
fallback/contenido correctos con entidad existente.

### Evidencia de verificación

- `./init.sh` → **VERDE** (96 archivos / 475 tests unitarios; +3 archivos,
  +5 tests netos respecto a la primera entrega).
- `pnpm db:reset` → OK, y después `./init.sh --full` → **VERDE completo,
  exit 0**: integración OK (incluye el int test nuevo de `getTopicBySlug`),
  build de producción OK, **E2E verdes**.
- Re-ejecución dirigida de los 3 specs de la regresión
  (`article/author/topic.spec.ts`): `15 passed, 3 skipped` — incluidos los
  6 tests de 404 en desktop-1440 y mobile-390.
- curl contra el dev server (antes y después del `db:reset`):
  - `/post/este-slug-no-existe` → **404**, `/author/no-existe` → **404**,
    `/topic/no-existe` → **404**, `/this-page-does-not-exist` → **404** —
    los cuatro renderizan el 404 del diseño ("This page wandered off").
  - `/`, `/post/sobre-el-ritmo`, `/author/mayalinde`, `/topic/poetry` → 200.
  - Skeletons preservados: el HTML streameado de `/` contiene el fallback
    del feed (`Loading stories…`), el de `/author/mayalinde` contiene
    `Loading author profile…` y el de `/topic/poetry` contiene
    `Loading topic…`; `/post/sobre-el-ritmo` ya NO contiene el skeleton del
    feed (scoping correcto).
- Fidelidad visual: **sin cambios** — los componentes de skeleton son los
  mismos shapes aprobados (solo cambió el mecanismo de montaje:
  fallback de `<Suspense>` en vez de `loading.tsx` de segmento); iDUxR y
  el resto de la entrega no se tocaron.
