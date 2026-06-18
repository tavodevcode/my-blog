# Implementación — feature 54 `fix_nav_scroll_reset`

**Estado:** implementada, pendiente de review (NO marcada `done`).
**Fecha:** 2026-06-17 · **Diagnóstico de partida:** `progress/explore_nav_scroll.md`.

## Bug y causa raíz

Al navegar cross-pathname desde el TopNav (Stories/Topics/Authors/About), la
página a VECES conservaba el scrollY de la ruta de origen y tapaba el nav. Causa:
la navegación soft cross-pathname corre `router.push` DENTRO de
`document.startViewTransition`; el scroll-to-top implícito de Next compite con el
intercambio de DOM de la VT y, cuando llega tarde respecto al snapshot/animación,
no se aplica al viewport final (de ahí el "a veces"). El foco NO era el culpable:
`focusNewPageHeading` ya usa `focus({ preventScroll: true })` — NO se tocó.

## Fix (archivo y función tocados)

**Archivo único de producción:**
`src/components/providers/transition-router-provider.tsx`

Hacemos NOSOTROS el reset de scroll, determinista, anclado al mismo `ready` que
ya usa el foco, en el **efecto de `pathname`** (que solo corre en cross-pathname).

1. **Helpers nuevos** (junto a `resolveTargetPathname`):
   - `resetScrollToTop()` → `window.scrollTo(0, 0)` (SSR-safe).
   - `hasHash(href)` → detecta ancla en el destino para no pisar deep-links.
2. **Ref nuevo** `skipScrollResetRef` (default `false` ⇒ resetear).
3. **Efecto de `pathname`** (tras el guard `didMountRef`), leyendo `transition`
   UNA sola vez y reusándolo para scroll y foco:

```ts
const transition = transitionRef.current
transitionRef.current = null

const skipScrollReset = skipScrollResetRef.current
skipScrollResetRef.current = false
if (!skipScrollReset) {
  if (transition?.ready !== undefined) {
    transition.ready.then(resetScrollToTop, resetScrollToTop)
  } else {
    resetScrollToTop()
  }
}

return scheduleFocusNewPageHeading(transition?.ready)
```

4. **`navigate`**, solo en la rama cross-pathname (después del early-return
   same-pathname), antes del fallback y de abrir la VT:

```ts
skipScrollResetRef.current = scroll === false || hasHash(href)
```

## Cómo se garantiza "cross-pathname only" (y no-regresión)

- **El efecto de `pathname` solo corre al cambiar `pathname`.** Las tabs f51
  (`/` → `/?feed=`) son same-pathname: salen en el early-return de `navigate`
  (`targetPathname === pathname` → `push` directo) y el efecto NUNCA se dispara
  → **f51 intacta** (scroll conservado). El reset vive exclusivamente aquí.
- **Mount inicial:** el guard `didMountRef` retorna antes de tocar el scroll → no
  roba scroll en la carga/SSR.
- **f28 (foco):** `focusNewPageHeading` y `scheduleFocusNewPageHeading` sin
  cambios; `focus({ preventScroll: true })` intacto. El `scrollTo(0,0)` y el
  `focus()` no compiten (el foco no provoca scroll; el scroll lo fijamos nosotros).
- **f29 (anclas same-page `#…`):** el fix vive después de la decisión de VT y solo
  en cross-pathname; los hash-only siguen cayendo a `<Link>` nativo (sin VT, sin
  TimeoutError). Además, un cross-pathname CON ancla (`/x#sec`) se salta el reset
  (`hasHash`) para respetar el deep-link.
- **`prefers-reduced-motion` / sin VT (Safari/Firefox):** en la rama fallback
  `transition` es `null` ⇒ `ready` undefined ⇒ reset SÍNCRONO en el commit. La
  ruta nueva también queda arriba (contrato). `scroll: false` explícito se respeta
  igual (futuro-proof de f51 si una tab fuese cross-pathname).

## Desviaciones del diagnóstico

Ninguna sustancial. Dos matices que el propio diagnóstico ya señalaba como
"consideraciones de regresión" y que SÍ implementé (no son opcionales para no
romper el contrato genérico del provider):
- Respetar `scroll === false` explícito en cross-pathname (vía `skipScrollResetRef`).
- No forzar el tope si el destino cross-pathname lleva ancla (`hasHash`).
Ambos se consumen por el mismo ref que el efecto resetea tras leerlo (no hay fuga
de estado entre navegaciones).

## Tests

**Unit** — `src/components/providers/transition-router-provider.test.tsx`
(mock de `startViewTransition` + `window.scrollTo` vía `vi.stubGlobal`),
nuevo bloque `scroll reset (f54)`:
- cross-pathname con VT → `scrollTo(0,0)` tras `transition.ready`.
- cross-pathname sin VT (fallback) → `scrollTo(0,0)` síncrono.
- same-pathname (tab `?feed=`, f51) → NO `scrollTo`.
- cross-pathname con `scroll:false` explícito → NO `scrollTo`.
- cross-pathname con ancla `#values` → NO `scrollTo`.
- mount inicial → NO `scrollTo`.

Verificación anti-falso-verde: muté el fix (deshabilité el reset) y SOLO los dos
casos "debe resetear" fallaron; los 4 "no debe resetear" siguieron verdes →
los tests son reales. (Mutación revertida.)

**E2E** — `e2e/view-transitions.spec.ts`, test nuevo
`cross-pathname desde el TopNav resetea el scroll al tope (f54)` (desktop, skip
mobile como el test de nav vecino): scrollea abajo en la ruta de origen y encadena
Authors→About→Topics→Stories; tras cada navegación assert `scrollY === 0` y
`topNav` (`navigation[name="Main"]`) `toBeInViewport()`. El encadenamiento cubre
el carácter intermitente. (No dupliqué el caso same-pathname: ya lo cubre
`home.spec.ts:64` f51.)

## Resultado de verificación

- `pnpm lint` limpio · `pnpm typecheck` limpio.
- `pnpm test:unit`: **808 passed** (133 files) — eran 802, +6 nuevos.
- `pnpm build`: OK.
- E2E `view-transitions.spec.ts` (desktop): **5/5** verde (incluye f54 nuevo,
  f24 nav, f29 ancla, reduced-motion).
- E2E regresión `home.spec.ts` + `a11y-seo.spec.ts` (ambos projects):
  **18 passed, 2 skipped** — f51 (feed-tab scroll) verde desktop+mobile;
  f28 (foco al `<h1>`) verde desktop; sitemap/robots/JSON-LD verde.

### Nota sobre `./init.sh`

`./init.sh` reporta FAIL únicamente en el check **"Hay 2 features en_progress
(máximo 1)"**, esperado: 54 y 55 están `in_progress` en paralelo (lote del
usuario). NO es regresión de esta feature y está fuera de mi scope (no edito el
estado de la 55). El resto de checks (tokens/hex, lint, typecheck, unit) verde.
`./init.sh --full` se valida por partes arriba (build + E2E relevantes con el
stack local arriba) verde; el único bloqueo del orquestador es el contador de
in_progress, que se resolverá al cerrar una de las dos features.

## Deuda/flaky ajeno conocido (no oculto)

Flakes de paralelismo ajenos a esta feature documentados en
`progress/current.md` (`mobile-extended.spec.ts:76`, `engagement.spec.ts:25`,
`dashboard.spec.ts:105`; pasan aislados). No los toqué. Las suites que ejecuté
(view-transitions, home, a11y-seo) corrieron limpias.

## Archivos modificados

- `src/components/providers/transition-router-provider.tsx` (helpers
  `resetScrollToTop`/`hasHash`, ref `skipScrollResetRef`, reset en efecto de
  `pathname`, set del ref en `navigate`).
- `src/components/providers/transition-router-provider.test.tsx` (bloque
  `scroll reset (f54)`: 6 tests + helper `installViewTransition` y stub de
  `scrollTo`).
- `e2e/view-transitions.spec.ts` (test f54 cross-pathname scroll reset).

Cero hex fuera de `globals.css`. Sin dependencias nuevas. Sin `console.log`. TS
estricto/neostandard limpio.
