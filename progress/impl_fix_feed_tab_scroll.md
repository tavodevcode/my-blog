# impl — feature 51 `fix_feed_tab_scroll`

> Fix: las pestañas del feed (y del dashboard) saltaban al inicio al cambiar.
> Estado: implementación COMPLETA, feature en `in_progress` (NO marcada `done`).

## Causa (resumen, detalle en `progress/explore_fix_feed_tab_nav.md`)

Las tabs del feed (Latest/Popular/Following) y del dashboard (Published/Drafts/
Archived) navegan a la **misma ruta** (`/` o `/dashboard`), solo cambia el query
(`?feed=` / `?tab=`). Esa navegación entra por la rama same-pathname del provider
(`transition-router-provider.tsx:246-248`), que hace `router.push` directo. Como
las tabs no pasaban `scroll`, llegaba `scroll: undefined` a `router.push`, y el
**scroll-to-top por defecto de Next** reseteaba la posición al tope. El foco-a-h1
de la f28 NO interviene: corre sobre `usePathname()` (deps `[pathname]`), que no
cambia con el query.

## Tabs tocadas (archivo:línea)

- `src/components/ui/feed-tabs.tsx:30` — añadido `scroll={false}` al
  `<TransitionLink>` del `TabLink` (tabs del home, sección `KE8wq`/frame `ogQAa`).
- `src/components/ui/dashboard-tabs.tsx:30` — añadido `scroll={false}` al
  `<TransitionLink>` del `TabLink` (tabs del dashboard, `?tab=`, frame `Vspox`).

Cambio quirúrgico: una prop por componente + comentario. NO se tocó la lógica de
queries del feed (f49) ni del dashboard (f46), ni el provider.

## Confirmación: `TransitionLink` propaga `scroll` end-to-end

Verificado leyendo el código (no fue necesario ningún ajuste; ya lo propagaba):

1. `transition-link.tsx:51` desestructura `scroll` de las props.
2. `transition-link.tsx:67` lo reenvía al provider:
   `router.navigate(url, { replace, scroll })`.
3. `transition-link.tsx:74` lo pasa también al `<Link>` nativo (caso fallback).
4. `transition-router-provider.tsx:233` `navigate` recibe `{ scroll }` y define
   `push` que llama `router.push(href, { scroll })` / `router.replace(...)`
   (`:236-238`).
5. La rama same-pathname (`:246-248`) — la que cubre el cambio de tab — invoca
   ese `push()` directo, así que `router.push('/?feed=...', { scroll: false })`
   conserva la posición.

Tests existentes ya lo cubrían: `transition-link.test.tsx:31-35` (reenvía
`scroll` a `navigate`) y `transition-router-provider.test.tsx:135-145` (respeta
`scroll: false` en `push`/`replace`). No requirió cambios en provider ni link.

## Tests añadidos

Enfoque dual (robusto): **unit determinista** (prueba el fix exacto) +
**E2E de comportamiento** (guarda contra el síntoma real, verificado que caza la
regresión).

- **Unit RTL** — `src/components/ui/feed-tabs.test.tsx` y
  `src/components/ui/dashboard-tabs.test.tsx`: se mockea `./transition-link` con
  un drop-in que reenvía las props a un `<a>` real y expone `scroll` como
  `data-scroll` (patrón de mock ya usado en el repo). Test nuevo en cada archivo:
  *"cada tab pasa scroll={false} para no saltar al inicio al cambiar (f51)"* —
  asevera `data-scroll="false"` en las 3 tabs de cada componente. (Razón del
  mock: `next/link` no refleja `scroll` como atributo del DOM, así que asertarlo
  sobre el `<a>` nativo no sería fiable; el mock lo hace determinista. El resto
  de aserciones del archivo —href/aria-current/clases— se conservan intactas.)
- **E2E** — `e2e/home.spec.ts`: test nuevo *"cambiar de pestaña del feed conserva
  la posición de scroll (f51)"*. Scrollea a un offset modesto (300px, región
  estable sobre el grid del feed para que el cambio de altura del contenido no
  clampe la medición), clica Popular (`force` + sin auto-scroll para aislar el
  reset), y asevera `window.scrollY > 200` tras navegar (el síntoma del bug es
  `scrollY → 0`). Viewport-agnóstico (corre en desktop-1440 y mobile-390).
  **Verificado como guard real**: quité `scroll={false}` de `feed-tabs.tsx` y el
  test FALLÓ en ambos projects (`scrollY` cayó a ~54), luego restauré el fix y
  volvió a verde.

## Resultado real

### `./init.sh` (rápido) — VERDE

```
[OK] feature_list.json válido (52 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes
 Test Files  131 passed (131)
      Tests  779 passed (779)   ← +2 (777 antes): los 2 tests de tabs f51
[OK] Entorno listo.
```

### E2E afectado — `pnpm exec playwright test e2e/home.spec.ts e2e/dashboard.spec.ts` (Supabase up)

```
13 passed · 3 skipped · 0 failed (12.8s)
```

- Los 3 *skipped* son los tests mobile del dashboard que el propio spec salta vía
  `test.skip(isMobile, ...)` (kebab/tabs del dashboard son solo-desktop, frame
  Vspox) — intencional, no flaky.
- El nuevo test f51 de scroll pasa en desktop-1440 y mobile-390.
- `dashboard.spec.ts:105` (Archive/Unarchive, marcado como flaky-ajeno) pasó
  limpio en esta corrida; no se tocó.
- No aparecieron los otros flaky-ajenos conocidos (a11y-seo/mobile-extended/
  engagement); no se tocó ninguno.

## Restricciones cumplidas

- Cero hex fuera de `globals.css` (check de `init.sh` verde). Solo pnpm.
- Cambio mínimo (1 prop por tab) + tests. Provider intacto. Lógica de queries
  (f49/f46) intacta. `transition-link.tsx`/`transition-router-provider.tsx` sin
  cambios (ya propagaban `scroll`).

## Archivos modificados

- `src/components/ui/feed-tabs.tsx` (+`scroll={false}` + comentario)
- `src/components/ui/dashboard-tabs.tsx` (+`scroll={false}` + comentario)
- `src/components/ui/feed-tabs.test.tsx` (mock de TransitionLink + test f51)
- `src/components/ui/dashboard-tabs.test.tsx` (mock de TransitionLink + test f51)
- `e2e/home.spec.ts` (test E2E de preservación de scroll)
- `feature_list.json` (51 → `in_progress`)
- `progress/current.md`, `progress/impl_fix_feed_tab_scroll.md`
