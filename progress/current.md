# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** (ninguna) — 54 y 55 `done` (pendientes de commit). Reporte del usuario: scroll del nav + footer inerte.
- **Inicio:** 2026-06-17
- **Agente:** leader (coordina implementer/reviewer por feature; se ejecutan en secuencia)

### Lote actual

- **54** `fix_nav_scroll_reset` — al navegar por el TopNav (Stories/Topics/Authors/About)
  la página a veces queda con el scroll de la ruta previa y tapa el nav. Causa raíz:
  `router.push` cross-pathname corre dentro de la View Transition y el scroll-to-top de
  Next llega tarde respecto al swap de DOM. Fix: `window.scrollTo(0,0)` anclado a
  `transition.ready`, SOLO en cross-pathname (no regresa f51/f28/f29). Diagnóstico:
  `progress/explore_nav_scroll.md`.
  - **DONE (pendiente de commit).** Tocado solo `transition-router-provider.tsx`:
    reset `window.scrollTo(0,0)` anclado a `transition.ready` (síncrono en fallback),
    SOLO cross-pathname; `skipScrollResetRef` respeta `scroll:false` y anclas `#…`.
    +6 unit (808 total). Review en `progress/review_fix_nav_scroll_reset.md`: el
    REJECTED inicial era solo por el flake transitorio `mobile-extended.spec.ts:76`;
    el leader re-corrió `./init.sh --full` → VERDE (exit 0, bloque 12 E2E OK) →
    veredicto efectivo APPROVED.
- **55** `footer_links_help_privacy_terms_rss` — Help/Privacy/Terms/RSS del footer son
  `<button disabled>` (A-003). **Decisión del usuario:** crear páginas reales /help,
  /privacy, /terms (molde /about, contenido boilerplate, fieles al design system) +
  **feed RSS real** /feed.xml desde `getFeedPosts` (con helper de escaping XML); footer →
  TransitionLink + `<a href=/feed.xml>`; reescribir footer.test.tsx; añadir las 3 rutas al
  sitemap. Scope: `progress/explore_footer_links.md`.
  - **DONE (pendiente de commit).** Review APPROVED (`progress/review_footer_links_help_privacy_terms_rss.md`); el reviewer verificó empíricamente que el feed NO filtra posts unlisted/programados/archivados. Informe:
    `progress/impl_footer_links_help_privacy_terms_rss.md`.
    - Creados: `src/lib/xml.ts`(+test), `src/app/feed.xml/route.ts`(+test),
      `(main)/{help,privacy,terms}/page.tsx`(+test c/u).
    - Editados: `footer.tsx` (4 links: TransitionLink x3 + `<a href=/feed.xml>`,
      fuera A-003 y title), `footer.test.tsx` (reescrito: 4 links/0 disabled),
      `sitemap.ts` (+3 rutas), `layout.tsx` (rel=alternate al feed).
    - `./init.sh --full` **VERDE a la primera** (unit 138 files/833 tests, int,
      build, e2e). Feed verificado funcional: `curl /feed.xml` → 21 items del seed,
      Content-Type rss+xml, `xmllint` well-formed OK.
    - NO hay frames Pencil para /help /privacy /terms → fidelidad = consistencia
      /about + tokens (protocolo visual MCP no aplica, sin referencia que comparar).

## Estado del backlog

**55/55 features en `done`.** Sin `pending` ni `in_progress`. (53 commiteada en `9ab37ce`; **54 y 55 pendientes de commit**.)

Lote previo (bugfixes de regresiones de las mejoras 46–49) + feature 53, del
2026-06-17 — ver `progress/history.md`:

- **50** `fix_editor_nested_form` — error de hidratación `<form>` dentro de `<form>` en `/write` — commit `db748eb`.
- **51** `fix_feed_tab_scroll` — pestañas del home/dashboard saltaban al inicio — commit `4c2ad4a`.
- **52** `fix_follow_buttons_coverage` — botones Follow inertes en /authors, /search y la bio del post — **pendiente de commit**.

## Notas / deuda conocida (no bloquea)

- Flakes e2e de paralelismo/arranque ajenos a estas features: `mobile-extended.spec.ts:76`,
  `engagement.spec.ts:25`, `dashboard.spec.ts:105` (pasan aislados). El flaky de foco f28
  (`a11y-seo.spec.ts:21`) ya se estabilizó (commit `a76af6d`). Conviene fijar `--workers`
  en `playwright.config.ts` para reducir estos flakes de paralelismo.
- Los tests E2E publican posts que persisten en la DB local (se ven "E2E archive harbor…"
  en el feed): `pnpm db:reset` los limpia. Si molesta de forma recurrente, valorar que los
  e2e limpien lo que crean o usen una DB de test aislada.
