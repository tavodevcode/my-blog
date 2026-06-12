# Review — feature 14 (search)

**Veredicto:** APPROVED (Ronda 2 — el único cambio requerido quedó resuelto y verificado)

> Único bloqueo: `./init.sh --full` salió ROJO en mi ejecución por una carrera
> entre dos int tests **previos a la f14** (f11). Todo lo específico de la f14
> pasó: código, arquitectura, tests, e2e, case-insensitive real cotejado por
> psql, interacción en browser real y fidelidad visual. La regla dura manda:
> no se aprueba con el gate en rojo, y el gate hoy es flaky.

## Checkpoints

- C1: [x] Arnés completo; `./init.sh` exit 0 (62 files / 313 unit tests verdes).
- C2: [x] Solo f14 `in_progress`; `current.md` describe la sesión activa; f14 NO marcada done.
- C3: [x] Capas respetadas (page compone queries de `lib/queries`; `SearchField` es client island sin fetching; `AuthorResultCard`/`SearchEmptyState` puros). Cero hex fuera de globals.css (init.sh). Cero `@supabase/supabase-js` en componentes (grep limpio). Sin `console.log`. Único lockfile `pnpm-lock.yaml`. `my-blog.ui.lib.pen` y `ejemplo-harness-subagentes-main/` intactos (git status limpio sobre ambos).
- C4: [ ] ← Razón: `./init.sh --full` ROJO en mi run — `get-featured-posts.int.test.ts > devuelve los posts con más claps` falló (esperado clapTotal 8, recibido 9 en `la-libreria-de-los-martes`). Es una **carrera** entre archivos int que corren en paralelo, no un fallo de la f14 (detalle abajo). Reproducida 1 de 3 re-runs de `pnpm test:int`. Todo lo demás de C4 cumple: tests colocados para cada pieza nueva, lint/typecheck limpios, e2e en `e2e/search.spec.ts`, build de producción verde.
- C5: [x] Sin archivos basura (script temporal del review eliminado; capturas en `progress/design-refs/`, carpeta ya trackeada); `history.md` tiene la entrada de la f13; f14 en su estado correcto.

## Verificación ejecutada (reviewer)

- `./init.sh` → **VERDE** (lint, typecheck, 62 files / 313 unit, cero hex).
- `./init.sh --full` → **ROJO** en paso 10 (test:int): 1 failed / 82 passed.
  Build y e2e se saltaron por el fallo; los ejecuté por separado:
  - `pnpm exec playwright test e2e/search.spec.ts` → 4 passed (desktop), 4 skipped (mobile → f22).
  - `pnpm run e2e` (suite completa, TRAS la cual corrí test:int) → **32 passed, 12 skipped**, sin regresiones.
  - `pnpm test:int` SIN reset tras los e2e, ×3 → runs 1 y 3 **verdes** (20 files / 83 tests, incluye search-posts/search-authors/search-topics/get-top-topics); run 2 **rojo** con el mismo fallo de get-featured-posts. Los 4 archivos int de búsqueda pasaron en los 3 runs.
  - `pnpm build` → verde (compila y genera las 13 rutas).
- Case-insensitive REAL (criterio 1): `curl /search?q=MAPAS` renderiza
  "1 story matches “MAPAS”" con solo la sección STORIES y la card
  `Mapas que mienten un poco` → `/post/mapas-que-mienten-un-poco`. psql coteja:
  `title ilike '%MAPAS%' or excerpt ilike` sobre published = exactamente ese
  slug; 0 profiles y 0 topics matchean → secciones omitidas correctamente.
  Además `search-posts.int.test.ts:10-14` cubre 'mapas' vs 'MAPAS' explícito.
- Browser real (playwright script, criterio 3): en `/search?q=ri`
  (psql: 9 posts, 1 autor Iris Okafor, 1 topic Writing — coincide con el
  count line renderizado) → Follow `disabled=true`, click forzado sobre él NO
  navega (URL intacta); click en la card → `/author/irisokafor`; pill TOPICS →
  `/topic/writing`.
- Search pill del nav (criterio 4): e2e lo cubre sin sesión; verificado además
  CON sesión (signup desechable + click en el pill → `/search`); en
  `top-nav.tsx` el `<SearchPill/>` se renderiza fuera del condicional de user.
- Empty state (criterio 2): `?q=porcupines in love` → "Nothing matches … — yet",
  ilustración rotada aria-hidden, "We looked everywhere", TRY con 3 topics
  reales linkeados (`a[href^="/topic/"]`, count 3 en e2e), "Write it yourself"
  → `/write`, "Browse topics" → `/topics` (desviación aceptada por el leader).
- Dev servers matados al final (`lsof :3000` vacío).

## Fidelidad visual (features de UI)

**APROBADA** (a falta de la comparación final del leader vía pencil)

- Frames comparados: LA8cn (resultados) y FKUgJ (empty) a 1440 full-page.
- Capturas: `progress/design-refs/review-f14-results.png` (`?q=ri`) y
  `review-f14-empty.png` (`?q=porcupines in love`).
- Resultados: head centrado con big field crayon (icono + valor + clear) y
  count line muted; kicker STORIES + grid 3-col de PostCards; card AUTHORS 560
  con avatar crayon, nombre Playfair, "Wrote 4 stories" y Follow secondary;
  pills TOPICS. Composición, tipografías y tokens coinciden.
- Empty: ilustración 300×280 rotada CCW con stroke + sombra crayon, título
  Playfair 30, texto centrado, fila TRY con 3 pills y las dos acciones crayon.
  Coincide.
- Desviaciones: solo las YA aceptadas por el leader (Follow disabled, counts y
  textos reales, "Show more stories" con >6 matches, secciones omitidas,
  sugerencias TRY desde la DB). El damero en algunos covers es deuda conocida
  del seed (f4), no de la f14.

## Cambios requeridos

1. **Hacer determinista el gate de integración** (es lo único que bloquea):
   `src/lib/queries/get-featured-posts.int.test.ts:54-61` hace una doble
   lectura NO atómica (primero `readClapRanking`, luego `getFeaturedPosts`)
   mientras `src/lib/queries/get-post-engagement.int.test.ts:51-53` aplaude
   `la-libreria-de-los-martes` (+2 claps con usuario desechable que luego se
   borra) en un archivo que vitest corre **en paralelo**. Si el clap entra
   entre las dos lecturas, los totales difieren en 1 y el assert `toEqual`
   revienta (evidencia: clapTotal 8 vs 9 en mi run de `./init.sh --full`;
   reproducido 1/3 re-runs). El comentario de get-post-engagement
   ("ni e2e ni los otros archivos int mutan este post") es falso para
   get-featured-posts, que lee los claps de TODOS los posts. Arreglo a
   elección del implementer, p. ej.: re-leer el ranking y reintentar una vez
   si difiere; tolerancia acotada en el assert; o secuenciar esos dos archivos
   (vitest `sequence`/`fileParallelism` solo para int). Tras el fix:
   `./init.sh --full` verde y `pnpm test:int` verde ×3 seguidas sin reset.

Nada más: el código de la f14 no requiere cambios.

## Ronda 2 — verificación del fix (reviewer, 2026-06-11)

**Veredicto de la ronda: APPROVED.** El único cambio requerido de la ronda 1
está aplicado y el gate es determinista. C4 pasa a **[x]**.

### Fix verificado (alcance exacto, sin extras)

- `vitest.int.config.ts:17` — `fileParallelism: false` SOLO en la config de
  integración, con comentario que explica la carrera (get-post-engagement
  muta claps mientras get-featured-posts hace la doble lectura no atómica).
  `vitest.config.ts` (unit) NO tiene `fileParallelism`: los 313 unit tests
  siguen corriendo en paralelo (62 files verdes en init.sh).
- `src/lib/queries/get-post-engagement.int.test.ts:12-18` — comentario falso
  corregido: ahora reconoce que otros archivos int SÍ leen los claps de todos
  los posts y referencia el `fileParallelism: false`. Sin cambios de asserts
  ni de código de producción (git diff cotejado: solo esos 2 archivos +
  bitácoras; `feature_list.json` solo `pending → in_progress`).

### Determinismo demostrado (ejecutado por mí)

- `./init.sh --full` → **VERDE** completo: lint, typecheck, 62 files / 313
  unit, Supabase arriba, **test:int verde** (paso 10, el que falló en la
  ronda 1), build OK, E2E verdes.
- `pnpm test:int` ×3 consecutivas SIN reset, inmediatamente después de los
  e2e del --full (la condición exacta que reprodujo el flake 1/3 en ronda 1)
  → **3/3 verdes**: 20 files / 83 tests (4.01s / 3.96s / 4.17s). Sobrecoste
  de la secuenciación ~3s, aceptable.
- `./init.sh` (default) → **VERDE**.
- Sin regresiones: misma cuenta de tests que en ronda 1 (313 unit / 83 int),
  E2E de la suite completa verdes dentro del --full.
- Higiene: puerto 3000 libre y cero procesos `next dev` al terminar;
  f14 sigue **in_progress** (NO done) en `feature_list.json`, a la espera
  del cierre del leader.

### Checkpoints (estado final)

- C1: [x]  C2: [x]  C3: [x]  C4: [x] (resuelto en esta ronda)  C5: [x]

El resto de la f14 (código, arquitectura, e2e, fidelidad visual) quedó
aprobado en la ronda 1 y no se tocó en la ronda 2.
