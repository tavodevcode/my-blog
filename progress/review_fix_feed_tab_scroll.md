# Review — feature 51 `fix_feed_tab_scroll`

**Veredicto:** APPROVED

Fix verificado de forma INDEPENDIENTE (no por la palabra del implementer): leí el
código fuente real, confirmé la cadena `scroll → router.push`, y comprobé la
efectividad del E2E quitando el fix yo mismo y viéndolo fallar.

## Checklist por acceptance

- **A1 — `scroll={false}` en las tabs del feed y del dashboard:** [x]
  - `src/components/ui/feed-tabs.tsx:30` — `scroll={false}` añadido al
    `<TransitionLink>` del `TabLink` (con comentario justificativo `:27-29`).
    `git diff HEAD` muestra SOLO esa adición (+ comentario).
  - `src/components/ui/dashboard-tabs.tsx:30` — idem, `<TransitionLink>` del
    `TabLink` (comentario `:27-29`). `git diff HEAD` SOLO esa adición.

- **A2 — `TransitionLink` propaga `scroll` end-to-end (incl. rama same-pathname):** [x]
  Confirmado leyendo el código (no por el report):
  1. `transition-link.tsx:49` desestructura `scroll` de props
     (tipo `ComponentProps<typeof Link>`, `:7`).
  2. `transition-link.tsx:67` lo reenvía al provider: `router.navigate(url, { replace, scroll })`.
  3. `transition-link.tsx:74` lo pasa también al `<Link>` nativo (caso fallback).
  4. `transition-router-provider.tsx:233` `navigate` extrae `scroll` de options y
     define `push()` → `router.push(href, { scroll })` / `router.replace(href, { scroll })`
     (`:235-239`).
  5. **Rama same-pathname** (`:245-248`): `resolveTargetPathname(href)` ignora
     query/hash; si el pathname destino == pathname actual, ejecuta ese `push()`
     directo y `return`. El cambio de `?feed=`/`?tab=` cae EXACTAMENTE aquí, así
     que llega `router.push('/?feed=popular', { scroll: false })` y se conserva la
     posición. Cadena completa y correcta.

- **A3 — El provider NO fue modificado:** [x]
  `git diff HEAD -- src/components/providers/transition-router-provider.tsx` → VACÍO.
  Igualmente `transition-link.tsx` sin cambios (diff vacío). El foco de la f28 corre
  sobre `usePathname()` (efecto con deps `[pathname]`, `:194-216`), que no cambia
  con el query → no interviene en el cambio de tab. Y usa `focus({ preventScroll: true })`
  (`:73`), así que ni aunque corriera movería el scroll. Correcto no tocarlo.

- **A4 — El test es EFECTIVO (cubre el bug real, no un assert trivial):** [x]
  - **Unit** (`feed-tabs.test.tsx:61-67`, `dashboard-tabs.test.tsx:60-65`):
    mockean `./transition-link` con un drop-in que expone `scroll` como
    `data-scroll`, y asertan `data-scroll="false"` en las 3 tabs de cada
    componente. Razonado: `next/link` no refleja `scroll` en el DOM, el mock lo
    hace determinista; el resto de aserciones (href/aria-current/clases) intactas.
  - **E2E** (`e2e/home.spec.ts:64-88`): scrollea a 300px, asevera `scrollBefore > 0`,
    clica Popular con `click({ force: true })` (evita que el auto-scroll del click
    contamine la medición), confirma URL `?feed=popular` y `aria-current=page`, y
    hace `expect.poll(scrollY).toBeGreaterThan(200)`. El síntoma del bug es
    `scrollY → 0`, que reventaría este assert → cobertura REAL del comportamiento.
  - **VERIFICACIÓN PROPIA del guard:** quité `scroll={false}` de `feed-tabs.tsx` y
    corrí solo ese test → **FALLÓ en ambos projects** (desktop scrollY=89,
    mobile scrollY=54, ambos < 200). Restauré el fix (archivo idéntico a HEAD,
    hash 64a0932) → **volvió a verde (2 passed)**. El test caza la regresión; no
    es trivial. (El cambio del dashboard, simétrico, queda cubierto por su unit
    test; el implementer fue explícito en que el E2E de scroll solo está en
    home.spec.ts — aceptable para un fix de una prop replicada.)

- **A5 — Cero hex fuera de globals.css; cambio quirúrgico:** [x]
  `./init.sh` → `[OK] Cero literales hex fuera de globals.css`. Los diffs son una
  sola prop + comentario por componente; NO se toca la lógica de queries de la f49
  (feed `?feed=`) ni de la f46 (dashboard `?tab=`/archive). Provider y link sin
  cambios.

## Fidelidad visual

**NO APLICA (fix puramente de comportamiento).** El cambio solo afecta la
restauración de scroll de `router.push`; no altera markup, layout, tokens ni
estilos. Los frames de diseño (Home ogQAa / sección KE8wq, Dashboard Vspox) no
cambian. El E2E confirma que `aria-current=page` sigue moviéndose correctamente
al cambiar de tab. No hubo que comparar píxeles porque no hay diff visual.

## Verificación ejecutada por el reviewer

### `./init.sh` (rápido) — VERDE
```
[OK] feature_list.json válido (52 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes
 Test Files  131 passed (131)
      Tests  779 passed (779)   ← +2 vs 777: los 2 tests de tabs f51
[OK] Entorno listo.
```

### E2E — `pnpm exec playwright test e2e/home.spec.ts e2e/dashboard.spec.ts` (Supabase local UP)
```
13 passed · 3 skipped · 0 failed (14.2s)  — 16 tests, 5 workers
```
- f51 `conserva la posición de scroll (f51)` → **PASS en desktop-1440 (home.spec.ts:64) y mobile-390**.
- 3 skipped: tests mobile del dashboard saltados por `test.skip(isMobile, …)`
  (kebab/tabs solo-desktop, frame Vspox) — intencional, no flaky.
- `dashboard.spec.ts:105` (Archive/Unarchive, flaky-ajeno conocido) pasó limpio.
- No aparecieron los otros flaky-ajenos (a11y-seo:21, mobile-extended:76, engagement:25).

### Verificación adicional del guard (quitar/restaurar el fix)
- Sin `scroll={false}`: f51 E2E FALLA en ambos projects (scrollY 54-89).
- Con el fix restaurado: f51 E2E verde (2 passed). Working tree limpio tras el experimento.

## Cambios requeridos
Ninguno. La implementación es correcta, mínima, bien testeada y no introduce
regresiones. Recomiendo cerrar la feature 51 (marcar `done`).

## Nota (no bloqueante, fuera de alcance)
Otras tabs same-pathname-por-query no tocadas por esta feature (p. ej.
`/library`, `/search?q=` si usaran `TransitionLink` para cambios de query)
tendrían el mismo salto. No es alcance de la f51; el explore ya lo dejó anotado
como posible homogeneización futura.
