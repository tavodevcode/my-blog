# Review — feature 20 `states_404` (404 y System States)

**Veredicto:** APPROVED (re-revisión 2026-06-12; primera pasada: CHANGES_REQUESTED, ver historial abajo)

**Fecha:** 2026-06-12 · **Agente:** reviewer

## Resumen

La implementación es fiel al diseño (iDUxR y R13FeO), respeta arquitectura y
convenciones, y `./init.sh` (rápido) está verde. Pero `./init.sh --full`
destapa una **regresión funcional grave**: los nuevos `loading.tsx` convierten
los 404 honestos de `/post/[slug]`, `/author/[username]` y `/topic/[slug]` en
soft-404 con **HTTP 200**. 6 tests e2e que estaban verdes desde las features
11–13 ahora fallan. No se puede aprobar.

## Hallazgos por severidad

### BLOQUEANTE — Regresión: `notFound()` ya no responde HTTP 404

- **Síntoma:** `pnpm e2e` → 6 fallos (desktop-1440 y mobile-390):
  - `e2e/article.spec.ts:42` — `/post/este-slug-no-existe` → esperado 404, **recibido 200**
  - `e2e/author.spec.ts:52` — username inexistente → esperado 404, **recibido 200**
  - `e2e/topic.spec.ts:59` — slug de topic inexistente → esperado 404, **recibido 200**
- **Reproducción directa (dev server, curl):**
  - `GET /post/este-slug-no-existe` → **200** (antes de f20: 404)
  - `GET /author/no-existe` → **200**
  - `GET /topic/no-existe` → **200**
  - `GET /this-page-does-not-exist` → 404 (correcto: ruta sin match, sin boundary de loading implicado — es lo único que verificó el implementer)
- **Causa raíz:** con un `loading.tsx` en el segmento, Next hace flush inmediato
  del shell + skeleton con status 200; cuando la página lanza `notFound()`
  durante el streaming ya es tarde para cambiar el status. Afecta a:
  - `src/app/(main)/loading.tsx` — al ser fallback de TODO el grupo `(main)`,
    arrastra también a `/post/[slug]` (que ni siquiera estaba en el alcance de
    los skeletons pedidos: feed/perfil/topic).
  - `src/app/(main)/author/[username]/loading.tsx`
  - `src/app/(main)/topic/[slug]/loading.tsx`
- **Por qué importa:** `docs/conventions.md` §Manejo de errores exige
  `notFound()` para recursos inexistentes y la suite e2e fija el contrato de
  status 404 honesto (SEO/clientes HTTP). `./init.sh --full` queda rojo →
  prohibido aprobar (regla dura del reviewer).
- **Dirección de arreglo sugerida (decide el implementer):** mantener los
  skeletons (los exige el acceptance) pero sin envolver el `notFound()` en el
  boundary de streaming. P. ej.: la página resuelve primero la existencia del
  recurso (query ligera, `notFound()` antes del primer flush) y streamea las
  listas pesadas dentro de `<Suspense fallback={<PostCardSkeleton/>…}>`; y el
  `loading.tsx` del grupo `(main)` debe dejar de cubrir `/post/[slug]`
  (moverlo al segmento de la home o sustituirlo por Suspense en `page.tsx`).

### MENOR (no bloqueante)

1. `src/app/(main)/loading.tsx` como fallback de todo el grupo hace que rutas
   sin skeleton propio (p. ej. `/about`, `/search`) muestren el skeleton del
   feed (grid de cards), que no es su geometría. Aceptable como fallback
   genérico, pero conviene revisarlo al arreglar el bloqueante.
2. `data-testid` en `Skeleton`/`PostCardSkeleton`: las convenciones prefieren
   roles/labels, pero al ser shapes decorativas `aria-hidden` no hay rol
   accesible posible — aceptado.

### Sin defecto (verificado OK)

- **Arquitectura:** `Skeleton`, `PostCardSkeleton`, `EmptyState` son `ui/`
  puros (sin fetching, sin `use client` innecesario). `not-found.tsx` lee la
  sesión vía `lib/queries/get-session-profile` + `lib/supabase/server`
  (patrón del layout (main)); cero `@supabase/supabase-js` directo.
  `error.tsx` `'use client'` (obligatorio en boundaries) y reutiliza
  `EmptyState` + `Button` crayon. El `console.error` del boundary es
  observabilidad intencional comentada (patrón oficial Next), no debug suelto.
- **Convenciones:** kebab-case, neostandard (lint verde), tokens sin hex
  (init.sh §5 verde), `next/image` para la ilustración, alias `@/`.
- **Tests:** 8 archivos nuevos, todos colocados; +23 tests (470 verdes).
  Cubren acceptance: CTAs del 404, reset() del error boundary, no-fuga del
  mensaje de error real, shapes y a11y de los skeletons (role=status único +
  aria-busy + shapes aria-hidden).

## Fidelidad visual (features de UI)

**APROBADA** (con limitación de método)

- **Limitación:** las herramientas MCP `pencil` no están disponibles en esta
  sesión de reviewer (solo Read/Bash). Fuente de verdad usada: las refs
  exportadas de los frames reales (`progress/design-refs/iDUxR.jpeg`,
  `progress/design-refs/R13FeO.jpeg`), tal y como prevé el protocolo del líder
  para este caso. El `.pen` no se tocó con Read/Grep.
- Frames comparados a 1440×900:
  - **404 (iDUxR)** vs `progress/design-refs/impl-f20-404.png` y captura
    propia `progress/design-refs/review-f20-404.png` (Playwright, dev server
    vivo, `/this-page-does-not-exist`): plate del erizo rotado con borde
    crayon, kicker ERROR 404 en accent-primary con tracking, Playfair 48
    "This page wandered off", copy centrado w440, CTAs Back home (primary
    crayon) + Search stories (secondary), 4 sparkles. **Sin desviaciones de
    composición.** Diferencia esperada: nav anónima (la ref tiene sesión;
    depende de datos, igual que en reviews anteriores).
  - **LOADING — SKELETON (R13FeO)** vs `impl-f20-loading-feed/topic/author.png`
    (verificadas también en crops ampliados): mismas shapes de la card
    fantasma (cover rounded-xl, pill rounded-full, 2 líneas, avatar 28 +
    línea), fill `surface-secondary/50`, geometrías reales de feed (3 col),
    topic (crest 92 + 3 col) y perfil (avatar 116 + 2 col + sidebar 332).
    **Sin desviaciones.**
  - **EMPTY — FOLLOWING FEED (R13FeO)** vs `EmptyState` (código + uso en
    error.tsx): círculo accent-secondary 72 con icono, título Playfair 28,
    texto Inter 15, acción secondary. Coincide con el frame. Los toasts y el
    botón loading de R13FeO quedan fuera del acceptance de la f20 — de acuerdo
    con la justificación del implementer.

## Verificación ejecutada

| Paso | Resultado |
|---|---|
| `./init.sh` | **VERDE** — hex 0, lint, typecheck, 93 archivos / 470 tests unitarios |
| `pnpm db:reset` | OK (necesario: la e2e de settings de la f19 había mutado el avatar de `saralowe` en la DB local — deriva de entorno, **no** atribuible a la f20) |
| `./init.sh --full` | **ROJO** — integración verde (110), build verde, **e2e 6 failed** / 40 passed / 20 skipped (los 6 fallos son los 404 vía `notFound()`) |

## Checkpoints

- C1: [x] arnés completo, `./init.sh` exit 0
- C2: [x] solo f20 en `in_progress`; `progress/current.md` describe la sesión activa
- C3: [x] capas, cero hex, sin supabase-js directo, sin console.log de debug, solo pnpm-lock.yaml, ejemplo-harness intacto
- C4: [ ] ← Razón: `./init.sh --full` rojo — 6 e2e fallando por la regresión de status 404→200 introducida por los `loading.tsx`
- C5: [ ] ← Pendiente de cierre de sesión (normal a estas alturas); las capturas nuevas siguen el patrón de `progress/design-refs/`

## Cambios requeridos

1. **Restaurar el HTTP 404 honesto** en `/post/[slug]`, `/author/[username]` y
   `/topic/[slug]` manteniendo los skeletons del acceptance: sacar el
   `notFound()` del boundary de streaming (existencia resuelta antes del primer
   flush + `<Suspense>` con los skeletons para el contenido pesado), o
   re-scopear los `loading.tsx` para que no envuelvan rutas con `notFound()`.
2. **Evitar que `src/app/(main)/loading.tsx` cubra `/post/[slug]`** (causa
   directa del fallo de `article.spec.ts`; el skeleton de feed tampoco es la
   geometría de un artículo).
3. Re-verificar: `pnpm db:reset` + `./init.sh --full` **verde completo**
   (los 6 e2e de 404 en ambos viewports incluidos) antes de volver a review.

Lo que NO hay que tocar: fidelidad visual (aprobada), componentes `ui/`
nuevos, `error.tsx`, `not-found.tsx` (su 404 de ruta-sin-match funciona) y los
tests unitarios — todo eso está bien.

---

## Re-revisión (2026-06-12) — corrección del bloqueante

**Veredicto final: APPROVED**

Alcance: focalizada en la corrección documentada en
`progress/impl_states_404.md` § "Corrección post-review". La fidelidad visual
de iDUxR/R13FeO ya quedó APROBADA en la primera pasada y no se re-ejecutó
completa; solo se verificó la no-regresión de lo tocado.

### Revisión del diff de la corrección

- `src/app/(main)/(home)/`: `page.tsx` y `loading.tsx` (renombrado
  `HomeLoading`) movidos al route group — el skeleton del feed queda scoped
  SOLO a `/`. Resuelve el bloqueante para `/post/[slug]` y de paso el MENOR §1
  de la primera pasada (`/about`, `/search` ya no heredan el skeleton del feed).
- `src/app/(main)/author/[username]/page.tsx`: sin `loading.tsx`; existencia
  con `getAuthorByUsername` + `notFound()` en el body (antes del primer
  flush), contenido pesado en `profile-content.tsx` dentro de
  `<Suspense fallback={<AuthorProfileSkeleton/>}>`. El skeleton
  (`profile-skeleton.tsx`) conserva las shapes aprobadas (avatar 116
  rounded-full, líneas 320/520/180, 4 `PostCardSkeleton` en 2 col, sidebar
  332×280 rounded-xl).
- `src/app/(main)/topic/[slug]/page.tsx`: ídem con la nueva query ligera
  `src/lib/queries/get-topic-by-slug.ts` (select de
  `id, name, slug, description`, `maybeSingle`, error envuelto — patrón de la
  capa queries; `generateMetadata` también la usa, ahorra la query pesada).
  Contenido en `topic-content.tsx` + `topic-skeleton.tsx` (crest 92
  rounded-xl, 6 cards en 3 col — shapes aprobadas). El guard `notFound()`
  residual en `topic-content.tsx` está justificado (carrera + narrowing).
- Arquitectura/convenciones: fetching solo en `app/` + `lib/queries` (cero
  supabase-js directo, `ui/` intacto), kebab-case, sin hex nuevos, tests
  colocados para cada archivo nuevo (+3 archivos, +5 tests netos; los tests
  de page validan el contrato 404-antes-del-flush con sentinel de
  `notFound()`).

### Verificación ejecutada

| Paso | Resultado |
|---|---|
| `pnpm db:reset` | OK |
| `./init.sh --full` | **VERDE completo, exit 0** — 96 archivos / 475 tests unitarios, integración OK, build OK, **E2E verdes** |
| Re-run dirigido `article/author/topic.spec.ts` | **15 passed, 3 skipped** — incluye los 6 tests de 404 (desktop-1440 y mobile-390) antes rojos |
| curl contra build de producción (`next start`) | `/post/no-existe`, `/author/no-existe`, `/topic/no-existe`, `/this-page-does-not-exist` → **HTTP 404** y los cuatro renderizan la página 404 del diseño ("This page wandered off"); `/`, `/post/sobre-el-ritmo`, `/author/mayalinde`, `/topic/poetry` → 200 |
| Skeletons preservados (R13FeO) | HTML streameado: `/` contiene `Loading stories…`, `/author/mayalinde` contiene `Loading author profile…`, `/topic/poetry` contiene `Loading topic…`; `/post/sobre-el-ritmo` ya **no** contiene el skeleton del feed (scoping correcto) |

### No-regresión visual

Los componentes de skeleton son los mismos shapes/clases aprobados en la
primera pasada — solo cambió el mecanismo de montaje (fallback de `<Suspense>`
en vez de `loading.tsx` de segmento). `not-found.tsx`, `error.tsx` y los
componentes `ui/` no se tocaron. Sin regresión visual.

### Checkpoints (actualización)

- C1: [x]
- C2: [x]
- C3: [x]
- C4: [x] ← `./init.sh --full` verde completo tras la corrección
- C5: [ ] ← Pendiente de cierre de sesión por el líder (capturas ya en `progress/design-refs/`)

Los "Cambios requeridos" 1–3 de la primera pasada quedan **resueltos**.
