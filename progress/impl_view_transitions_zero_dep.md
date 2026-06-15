# Impl — feature 24 view_transitions_zero_dep

Wrapper propio sobre `document.startViewTransition()`, sin dependencias nuevas
y sin el flag experimental de Next / `<ViewTransition>` de React (no existe en
el build estable 19.2.4). Crossfade de raíz gated por `prefers-reduced-motion`.

## Archivos creados

- `src/lib/motion/use-prefers-reduced-motion.ts` — hook SSR-safe vía
  `useSyncExternalStore` (server snapshot `false`, cliente sincronizado a la
  media query `(prefers-reduced-motion: reduce)`). Se eligió
  `useSyncExternalStore` en vez de `useEffect + setState` porque el lint
  (`react-hooks/set-state-in-effect`) prohíbe el setState síncrono en efecto.
- `src/lib/motion/use-prefers-reduced-motion.test.ts` — 5 tests (reduce/no,
  cambio reactivo, desuscripción, SSR sin matchMedia).
- `src/components/providers/transition-router-provider.tsx` (`'use client'`) —
  context provider. `navigate(href, { replace?, scroll? })`:
  - Feature-detection: si no existe `document.startViewTransition` o
    `prefers-reduced-motion: reduce`, navega directo con `router.push/replace`.
  - Si existe: `document.startViewTransition(() => new Promise(resolve => { resolveRef.current = resolve }))`
    y dispara `router.push/replace`.
  - `useEffect` sobre `usePathname()` resuelve `resolveRef.current?.()` tras el
    commit asíncrono de React 19 (evita la race condition). Maneja transición
    abortada vía `transition.finished.catch(...)` y cleanup al desmontar.
  - `useTransitionRouter()` devuelve `null` fuera del provider para que
    `TransitionLink` caiga al `<Link>` nativo sin lanzar (clave para no romper
    los tests RTL que montan componentes sin provider).
- `src/components/providers/transition-router-provider.test.tsx` — 6 tests
  (mock de `document.startViewTransition`, `useRouter`, `usePathname`: fallback
  sin API, fallback con reduce, VT disponible, replace+scroll, null fuera del
  provider).
- `src/components/ui/transition-link.tsx` (`'use client'`) — drop-in de
  `next/link`. Reenvía `ComponentProps<typeof Link>`. Intercepta `onClick`:
  llama al `onClick` del caller primero; deja el comportamiento nativo si
  `defaultPrevented`, modificador (meta/ctrl/shift/alt), botón ≠ 0, `target`
  ≠ `_self`, href externo, o si no hay provider. Si no, `preventDefault()` +
  `navigate(url, { replace, scroll })`.
- `src/components/ui/transition-link.test.tsx` — 9 tests (render href, click
  normal llama navigate, replace/scroll, metaKey NO navega, target=_blank NO,
  href externo NO, onClick del caller antes de navegar, preventDefault del
  caller corta, null fuera del provider).
- `e2e/view-transitions.spec.ts` — 3 specs (×2 projects): Home → post → back
  con contenido cargado; navegación nav Authors→About sin congelarse;
  `emulateMedia({ reducedMotion: 'reduce' })` navega instantáneo y correcto.

## Archivos modificados

- `src/app/layout.tsx` — `<TransitionRouterProvider>` envuelve `{children}`
  dentro de `<body>`.
- `src/app/globals.css` — tokens `--duration-page: 220ms` y
  `--ease-page: cubic-bezier(.4,0,.2,1)` en `@theme`; crossfade
  `::view-transition-old/new(root)` (keyframes page-fade-in/out) bajo
  `@media (prefers-reduced-motion: no-preference)`; bloque de corte
  `@media (prefers-reduced-motion: reduce)` con
  `::view-transition-group/old/new(*) { animation: none !important; }`.
  Cero hex nuevos (solo tiempos/eases).

## Links reemplazados (next/link → TransitionLink)

Navegación interna real de la app. Tras el cambio NO queda ningún
`import ... from 'next/link'` en `src/` salvo dentro del propio
`transition-link.tsx` (el wrapper).

- Layout: `top-nav.tsx` (logo + search pill; los NavLink ya pasan por el wrapper
  vía nav-link), `tab-bar.tsx`, `mobile-nav.tsx`, `user-menu.tsx`.
- UI base reutilizada en todas las rutas: `nav-link.tsx`, `button.tsx` (variante
  con href), `tag-pill.tsx` (variante con href → topic).
- Cards/listas: `post-card.tsx`, `author-directory-card.tsx`,
  `author-result-card.tsx`, `story-row-menu.tsx`, `dashboard-tabs.tsx`.
- Artículo/auth/editor: `post-article.tsx`, `auth-back-link.tsx`,
  `auth-form-panel.tsx`, `signin-form.tsx`, `settings-menu.tsx`,
  `write-editor.tsx`, `app/(main)/post/[slug]/page.tsx` (link "Browse all").

Nota: `featured-story-card.tsx` y `story-row.tsx` no importan `next/link`
directamente; navegan vía `<Button href>` / `<TagPill href>`, ya migrados. Los
hrefs externos quedan cubiertos por la feature-detection del wrapper (caen al
`<Link>` nativo).

## Verificación

- `./init.sh` → verde (cero hex fuera de globals.css, lint, typecheck,
  548 unit tests / 106 files).
- `./init.sh --full` → verde de punta a punta: supabase up, integración,
  `pnpm build` OK, E2E Playwright verdes en `desktop-1440` y `mobile-390`.
- `package.json` y `pnpm-lock.yaml` sin cambios → cero dependencias nuevas.

## Notas

- Ningún test RTL existente se tocó: `TransitionLink` cae al `<Link>` nativo
  cuando no hay provider, así que los componentes montados aislados siguen
  renderizando un `<a>` con su href (los 529 tests previos siguen verdes; el
  total subió a 548 con los 20 nuevos).
- No se leyó el `.pen` (feature no-UI de comportamiento; la fidelidad visual de
  shared elements es la feature 25).
