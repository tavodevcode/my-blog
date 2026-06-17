# Estabilización del flaky `e2e/a11y-seo.spec.ts:21` (deuda f28)

**Estado: PASS — 10/10 confirmado (de hecho 100/100 en la suite completa del archivo, dos corridas).**

Worktree: `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831`
Rama: `claude/suspicious-bhaskara-67f831`

---

## 1. Causa raíz confirmada (verificada empíricamente, no por lectura)

El test #2 (`tras navegar por un Link, el foco queda en el <h1> del destino`)
navega `/` → click "Authors" → `/authors` y asevera `toBeFocused()` sobre el `h1`.

### Reproducción del fallo
`pnpm exec playwright test e2e/a11y-seo.spec.ts -g "tras navegar por un Link" --project=desktop-1440 --retries=0 --repeat-each=5`
→ **5/5 fallaron** en aislamiento. Mensaje clave:

```
14 × locator resolved to <h1 ...>Authors</h1>
   - unexpected value "inactive"
```

El `<h1>Authors</h1>` del destino **existe y es estable** (resuelto 14 veces),
pero está `inactive` (sin foco). El `page-snapshot` del error-context lo confirma:
`generic [active] [ref=e1]` → el foco quedó en el **contenedor raíz genérico**, no
en el `h1`.

### Diagnóstico instrumentado (spec temporal, ya borrado)
Registré `focusin`/`focusout` + `document.activeElement` tras el click. El timeline
reveló la secuencia EXACTA y la causa real:

```
focusin: A.motion-nav-link "Authors"      ← el link clicado
focusout: A
focusin: MAIN#main "Loading authors…"     ← el provider enfoca el <main> del LOADING
focusout: MAIN
focusin: H1 "Authors"                      ← (solo a veces, tarde) el h1 real
```

La pieza que faltaba en la investigación previa: **`/authors` tiene un
`loading.tsx`** (`src/app/(main)/authors/loading.tsx`) que renderiza
`<main id="main" aria-busy="true">` con skeletons y **SIN `<h1>`** (Suspense
fallback). La cadena de asincronías es:

1. Click → `router.push('/authors')` dentro de `startViewTransition`.
2. Next pinta primero el **fallback de Suspense** (`loading.tsx`): `#main` existe
   pero **no hay `<h1>`**.
3. El `useEffect([pathname])` corre (pathname ya es `/authors`) y
   `focusNewPageHeading` enfocaba el `#main` del loading (no hay h1 → fallback al
   `main`). Con el rAF único original, **se daba por satisfecho y dejaba de
   actuar**.
4. El server component async resuelve y React **reemplaza** el subárbol del `main`
   por el contenido real (con el `<h1>Authors</h1>`). El efecto **NO se vuelve a
   disparar** (mismo `pathname`), así que nadie mueve el foco al `h1`. Según cómo
   React reemplace el nodo, el foco cae al `<main>` o al **contenedor raíz** → de
   ahí `e1 [active]` y `unexpected value "inactive"`.

Es una carrera de **dos asincronías encadenadas**: (a) el intercambio del DOM de la
View Transition y, sobre todo, (b) el reemplazo del fallback de Suspense por el
contenido real. El rAF único ni esperaba (a) ni sobrevivía a (b).

### ¿Bug de test o de producto?
**De PRODUCTO.** Cualquier usuario de teclado/lector de pantalla que navegue a una
ruta con `loading.tsx` (las que hacen fetch en server) puede quedar con el foco en
el `<main>` del skeleton o perdido en el contenedor raíz cuando llega el contenido
real — exactamente el objetivo de a11y que la f28 pretendía garantizar. El test
solo destapaba un fallo real.

---

## 2. Decisión: B (arreglar la causa real) + A (defensa en profundidad en el test)

Tal como sugería el coordinador. Justificación: la causa es de producto (foco
perdido para a11y real), así que **parchear solo el test sería esconder el bug**.

### B — Provider (`src/components/providers/transition-router-provider.tsx`)

`focusNewPageHeading` ahora devuelve un `FocusOutcome` (`'resolved' | 'pending' |
'no-target'`) en vez de un `boolean`, distinguiendo el destino definitivo de un
foco intermedio:

- `#main h1` presente → enfoca el h1 → `'resolved'` (destino final).
- `#main` sin h1 y **sin** `aria-busy` → página final legítima sin h1 → enfoca el
  `main` → `'resolved'` (fallback que ya existía, preservado).
- `#main` sin h1 **con `aria-busy="true"`** (loading.tsx) → enfoca el `main` para
  **no perder el foco**, pero devuelve `'pending'` → el caller **sigue esperando**
  el `<h1>` real.

`scheduleFocusNewPageHeading` se reescribió de "un rAF a ciegas" a un perseguidor
robusto que sobrevive a las dos asincronías:

- Si hay View Transition, espera a **`transition.ready`** (DOM nuevo ya
  intercambiado) antes del primer intento. La `transition` se pasa desde
  `navigate` vía una nueva `transitionRef` que el efecto de `pathname` consume.
- Un **`MutationObserver`** sobre `document.body` reintenta el foco en cada
  mutación hasta que `focusNewPageHeading()` devuelve `'resolved'`. Esto cubre el
  reemplazo del fallback de Suspense **sin adivinar cuántos frames tarda el
  servidor** (la razón por la que un presupuesto fijo de frames —probé 20 y 30—
  NO bastaba bajo carga: la VT shared dura hasta 320ms y la query del server
  añade más).
- **Deadline duro** `FOCUS_DEADLINE_MS = 4000` como red de seguridad: si el
  destino nunca llega, hace un último intento (deja el foco en lo mejor
  disponible, p. ej. el `<main>`) y se desconecta. Nunca observa para siempre.
- Devuelve un cancelador que el `useEffect` limpia si el `pathname` vuelve a
  cambiar antes de tiempo (desconecta el observer y limpia el timer).

**La garantía de a11y NO cambia:** el foco sigue yendo al `<h1>` del destino (o al
`#main` como fallback). Solo se elimina la carrera y se endurece para que el foco
aterrice de forma observable y definitiva.

### A — Test E2E (`e2e/a11y-seo.spec.ts`)

Antes de `await expect(heading).toBeFocused()` se añadió una espera observable:

```ts
await page.waitForFunction(
  () => document.activeElement?.tagName === 'H1' &&
    document.activeElement?.textContent === 'Authors'
)
```

En vez de asumir "el rAF ya corrió", esperamos a que el foco aterrice en el `h1`
correcto de forma observable. La aserción `toBeFocused()` se mantiene y **sigue
siendo significativa** (el h1 DEBE quedar enfocado). Defensa en profundidad: si en
el futuro el provider volviera a tardar, el test esperaría en vez de flaquear, y
sólo fallaría si el foco realmente nunca llega.

---

## 3. Diff conceptual por archivo

### `src/components/providers/transition-router-provider.tsx` (+147 / −~30)
- `focusNewPageHeading()`: retorno `boolean` → `FocusOutcome`; nueva lógica
  `aria-busy` para no dar por bueno el `<main>` del loading; sólo llama `focus()`
  si el target no está ya enfocado (evita robar foco en cada mutación).
- `MAX_FOCUS_FRAMES` (constante de frames) **eliminada**; sustituida por
  `FOCUS_DEADLINE_MS = 4000`.
- `scheduleFocusNewPageHeading(whenReady?: Promise<unknown>)`: reescrito a
  `transition.ready` + `MutationObserver` + deadline; devuelve cancelador que hace
  `observer.disconnect()` + `clearTimeout`.
- Nueva `transitionRef = useRef<ViewTransition | null>(null)`; `navigate` la
  setea con la `transition` creada; el `useEffect([pathname])` la consume
  (`scheduleFocusNewPageHeading(transition?.ready)`) y la limpia.

### `src/components/providers/transition-router-provider.test.tsx` (+ / −, 12 tests pasan)
- Import de `waitFor`.
- `al cambiar de ruta mueve el foco al <h1>`: simplificado (sin mock de rAF; el
  foco es síncrono sin VT en jsdom).
- **Nuevo** `persigue el <h1> real cuando el destino aún muestra el loading
  (Suspense)`: reproduce la causa raíz — commit 1 = `<main aria-busy>` sin h1 (foco
  va al main pero el scheduler sigue), commit 2 = contenido con `<h1>` → el
  observer mueve el foco al h1 (`await waitFor`).
- `si el destino no tiene <h1> y no está cargando, enfoca el <main> (fallback)`:
  confirma que el fallback legítimo (sin `aria-busy`) sigue resolviendo en el
  `<main>`.
- Reemplazados los dos tests basados en cola de rAF manual (ya no aplican al
  modelo MutationObserver).

### `e2e/a11y-seo.spec.ts` (+10 / −2)
- Añadido `page.waitForFunction(...)` antes de `toBeFocused()` (defensa A). Resto
  del archivo intacto (skip-link, dialog cover, sitemap, robots, OpenGraph).

---

## 4. Decisión sobre `workers` en `playwright.config.ts`: NO tocar

Justificación empírica:
- La causa real del flaky de a11y estaba en el provider y ya está resuelta a nivel
  de código, **robusta bajo paralelismo** (ver §5: a11y + view-transitions + home +
  authors con `--repeat-each=3` → 69/69, 0 fail).
- Los specs que reviews previos marcaron (`reset-password.spec.ts`,
  `scheduled-publish.spec.ts`) pasaron **25/25** con `--repeat-each=5` bajo el
  paralelismo por defecto (5 workers en esta máquina de 10 CPUs). No reprodujeron
  flakiness ahora.
- Fijar `workers` sería un parche que **enmascara** contención sin arreglar causa,
  y viola la regla de "cambio mínimo y aislado". Si esos otros specs flaquean en CI
  es deuda aparte (probablemente datos compartidos / timing de Mailpit), fuera del
  alcance de esta tarea.

`playwright.config.ts` queda **sin cambios**.

---

## 5. Verificación (salidas íntegras)

### Entorno
`pnpm exec supabase status` → running (sólo `imgproxy` y `pooler` parados, irrelevantes para estos tests). Dev server en `:3000` → HTTP 200 (`reuseExistingServer:true`).

### Prueba anti-flaky — CRITERIO DE ÉXITO
`pnpm exec playwright test e2e/a11y-seo.spec.ts --retries=0 --repeat-each=10`

```
20 skipped
100 passed (25.9s)
```
(El test #2 y el dialog-cover hacen `test.skip` en mobile-390 → 20 skips esperados
= 2 tests × 10 repes. El test #2 corre 10× en desktop-1440 y pasa 10/10.)

Segunda corrida (reproducibilidad, `--reporter=line`):
```
20 skipped
100 passed (23.5s)
```

Aislado el test exacto en desktop:
`... -g "tras navegar por un Link" --project=desktop-1440 --retries=0 --repeat-each=10`
```
10 passed (5.7s)
```

### `workers` — confirmación de que NO aporta / no empeora
`pnpm exec playwright test e2e/reset-password.spec.ts e2e/scheduled-publish.spec.ts --retries=0 --repeat-each=5`
```
15 skipped
25 passed (22.7s)
```

Estrés de paralelismo del fix (a11y junto a otros specs que navegan/usan VT):
`pnpm exec playwright test e2e/a11y-seo.spec.ts e2e/view-transitions.spec.ts e2e/home.spec.ts e2e/authors.spec.ts --retries=0 --repeat-each=3`
```
9 skipped
69 passed (19.8s)
```

### `./init.sh` (rápido) — todo verde
```
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes
 Test Files  128 passed (128)
      Tests  743 passed (743)
[OK] Entorno listo. Puedes empezar a trabajar.
```

---

## 6. Reglas / alcance
- Solo pnpm. Cero hex fuera de `globals.css` (verificado por init.sh).
- Cambios acotados a 4 archivos: `src/components/providers/transition-router-provider.tsx`,
  su `.test.tsx`, `e2e/a11y-seo.spec.ts`, `progress/current.md`.
- No se tocó `playwright.config.ts`, ni features no relacionadas, ni
  `ejemplo-harness-subagentes-main/`, ni `feature_list.json` (f28 ya `done`).
- Spec de diagnóstico temporal creado y **borrado**; `test-results/` limpiado.
- Pendiente: revisión por el `reviewer` (incluye `./init.sh --full`).
