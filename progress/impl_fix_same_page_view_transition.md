# Feature 29 — fix_same_page_view_transition

## Causa raíz

`TransitionLink` interceptaba TODO href interno no externo, incluidos los
hash-only (`#latest`) y los que resuelven al pathname actual. Al interceptar
llamaba `router.navigate(url)`, y el provider abría
`document.startViewTransition(() => new Promise(resolve => { resolveRef.current = resolve }))`
seguido de `router.push('#latest')`. Como `push('#latest')` NO cambia
`usePathname()`, el `useEffect([pathname])` que resuelve `resolveRef` nunca se
disparaba → la promesa quedaba colgada → la View Transition expiraba (~4s) →
`TimeoutError: Transition was aborted because of timeout in DOM update`.

Spots que lo disparaban: botón "Start reading" (`Button href='#latest'` →
`TransitionLink`) en `src/app/(main)/(home)/page.tsx`, y el link
"Browse all stories" (`href='/#latest'`) en `src/app/(main)/post/[slug]/page.tsx`.

## Fix (3 partes)

### Parte 1 — `src/components/ui/transition-link.tsx`
Nueva guarda `isHashOnly(url)` (href que empieza por `#`). Añadida a las guardas
existentes del `handleClick`:
`if (url === null || isExternal(url) || isHashOnly(url)) return`. Un href
hash-only cae al comportamiento nativo de `<Link>`, que hace el scroll de ancla
del navegador sin tocar la ruta.

### Parte 2 — `src/components/providers/transition-router-provider.tsx`
Helper `resolveTargetPathname(href)` SSR-safe (`new URL(href, window.location.href).pathname`,
protegido con `typeof window` y `try/catch`). En `navigate()`, antes de abrir la
VT: si `targetPathname === pathname` actual (cambio de hash o de query sin
cambiar de ruta) → `push`/`replace` directo SIN `startViewTransition`. Cubre
hrefs relativos, absolutos y `#...` (resuelven al pathname actual). `pathname`
añadido a las deps del `useCallback`.

### Parte 3 — Backstop defensivo (mismo provider)
Al abrir una VT real se programa `backstopRef = setTimeout(0)` que, si sigue
pendiente, resuelve `resolveRef.current?.()` y lo limpia — igual que el efecto de
pathname. Así ninguna navegación same-page imprevista cuelga 4s. La navegación
normal entre rutas NO se rompe: el `useEffect([pathname])` llega primero, resuelve
el ref y limpia el timer (`clearTimeout`). El timer también se limpia en el
cleanup del provider para evitar timers huérfanos.

La gestión de foco (`focusNewPageHeading`) y la lógica de las features 24/28
quedan intactas. El skip-link nativo del layout no se tocó. Cero CSS, cero deps,
cero hex.

## Tests añadidos

- **`transition-link.test.tsx`**: `href hash-only (#foo): NO llama navigate`.
- **`transition-router-provider.test.tsx`**:
  - `mismo pathname (hash-only #latest): NO abre View Transition, push directo`.
  - `mismo pathname con query distinta: NO abre View Transition`.
  - `pathname distinto: SÍ abre View Transition` (control positivo).
- **`e2e/view-transitions.spec.ts`**: `ancla same-page (#latest en Home): sin
  TimeoutError y hace scroll al ancla` — registra `page.on('pageerror')`, clica
  "Start reading" (`href=#latest`), verifica `#latest` en viewport y cero errores
  `TimeoutError`/`timeout in DOM update`. Corre en desktop-1440 y mobile-390.

## Resultado

- `./init.sh` (rápido): **verde**. Unit 601 passed / 111 files (eran 597 + 4
  nuevos). Lint, typecheck, hex-check OK.
- `./init.sh --full`: lint/typecheck/unit/int/build **verdes**. La suite E2E con
  `pnpm run -s e2e` (workers por defecto) tuvo 1 fallo por la flakiness
  documentada de concurrencia (`a11y-seo.spec.ts:21` navegación a /authors), que
  pasa en aislamiento. Con `--workers=2` (como indica la tarea):
  `pnpm exec playwright test --workers=2` → **87 passed, 21 skipped, 0 failed**.
  El test nuevo pasa en ambos projects.

Feature dejada `in_progress`. NO marcada `done` (pendiente de reviewer).
