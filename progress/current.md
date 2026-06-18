# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** (ninguna) — 56 `i18n_foundation_chrome` **DONE** (review APPROVED, pendiente de commit). Sigue 57 `i18n_translate_rest` (`pending`, XL).
- **Inicio:** 2026-06-17
- **Agente:** leader (coordina implementer/reviewer por feature).
- **Infra:** el leader fijó `workers:3` + `retries:1` en `playwright.config.ts` (estabiliza la deuda de flakes de paralelismo; gate ahora fiable).

### Implementer 56 — FIX selector mobile (vuelve a review)

> Review `progress/review_i18n_foundation_chrome.md` = REJECTED por **1 defecto real**:
> el `LanguageSwitcher` (ES|EN) que se añadió al cluster derecho de la barra superior
> mobile se SOLAPA con el logo `gusblog` centrado a 390px (~81px), rompiendo la fidelidad
> de PvN67 (☰ | logo | theme+search+avatar — sin selector inline). Pasó el gate verde
> porque ningún test comprobaba el no-solape. Todo lo demás está correcto.
>
> **Fix (plan):** (1) sacar `LanguageSwitcher` del cluster derecho de la barra → la barra
> vuelve FIEL a PvN67. (2) Reubicarlo DENTRO del menú/drawer de la hamburguesa (sitio
> natural del control de idioma en mobile, lo que el plan §8 especificaba), visible para
> usuario anónimo Y autenticado. (3) Actualizar `mobile-nav.test.tsx`. (4) Guard
> anti-regresión E2E en `mobile-core.spec.ts` (project mobile-390): a 390px en /es, logo
> y controles de nav con bounding boxes DISJUNTOS, sin scroll horizontal, y selector
> alcanzable en el menú. Desktop (TopNav) NO se toca. NO marcar done.

Fases A1+A2 del plan implementadas. Informe completo: `progress/impl_i18n_foundation_chrome.md`.

- **next-intl@4.13.0** instalado (peerDeps `next ^16.0.0` + `react ^19.0.0` OK; latest=4.13.0).
- **Convención Next 16.2.9 verificada EMPÍRICAMENTE** en `node_modules/next`: `middleware`
  deprecado (warnOnce → usar `proxy`); ambos a la vez lanzan error. → `src/middleware.ts` →
  **`src/proxy.ts`** con función `proxy`. El build lista `ƒ Proxy (Middleware)`.
- **Fundación**: `src/i18n/{routing,navigation,request,server-redirect}.ts`, plugin en
  `next.config.ts`, `messages/{es,en}.json`.
- **Rutas** movidas bajo `src/app/[locale]/` ((main)/(home)/(auth)/(editor) + auth/recovery);
  `[locale]/layout.tsx` (html lang + provider + setRequestLocale + generateStaticParams + skip-link
  i18n + theme cookie); root layout passthrough; `/`→`/es`.
- **not-found/error** (gotcha resuelto, fallo REAL no flake): `[locale]/(main)/not-found.tsx`
  solo-contenido (chrome del (main)/layout, 1 footer); `app/not-found.tsx` raíz con `<html>/<body>`
  propio (red de seguridad fuera de [locale]); `app/error.tsx` → `app/global-error.tsx` con html/body;
  nuevo `[locale]/error.tsx`. Sin esto, una URL sin match en /es daba 2 footers + "Missing html/body".
- **Middleware compuesto** `src/proxy.ts`: next-intl primero (corta si redirige), luego
  `updateSession` con des/re-prefijado de auth (`stripLocale` + `/${locale}/signin`), fusionando
  cookies. Redirects de actions/pages vía helper `localizedPath` + `redirect` nativo (el de
  next-intl pierde `never` y rompe el narrowing). Auth E2E verde.
- **Navegación**: `TransitionLink`/provider/nav → `@/i18n/navigation`. Same-page (f51) compara
  `window.location.pathname` (con prefijo) en ambos lados. Fix del `TimeoutError` de VT
  (`updateCallbackDone.catch` + safety timer 1500ms). f51/f28/f54 + VT verificados.
- **Selector** `language-switcher.tsx` (ES|EN píldora, tokens del ThemeToggle, sin frame Pencil)
  en TopNav+MobileNav; `router.replace(pathname,{locale})` fuera de la VT.
- **Chrome traducido** (TopNav/MobileNav/Footer/UserMenu/TabBar/skip-link) + metadata global.
  El resto de la UI queda en inglés (es f57).
- **Tests**: helper `src/test/render-intl.tsx`; mocks globales en `vitest.setup.ts`
  (`@/i18n/navigation`, `getLocale`, `next/font/google`) + `deps.inline` next-intl en
  `vitest.config.ts`; unit del chrome a español; 25 E2E a `/[locale]` (chrome ES por rol,
  pantallas EN). `middleware.int.test.ts` a paths prefijados.
- **Gates**: `./init.sh` VERDE (842 unit/140 files). `./init.sh --full`: lint/tsc/unit/int(181)/
  build VERDES; E2E **128/0 con `--workers=3`**. Con 8 workers, ~1 flake aleatorio por corrida
  que PASA aislado (deuda de paralelismo turbopack ya conocida; NO regresión).

## i18n (features 56-57) — decisiones del usuario + plan

- **Alcance:** multi-idioma — **español por defecto** + inglés disponible con **selector**.
- **Librería:** **next-intl 4.13.0**. **Routing:** **prefijo de locale** `/es` (default) + `/en` (`localePrefix:'always'`).
- **Contenido seed:** se queda en inglés (es data de muestra); i18n cubre solo la UI.
- **Plan de integración:** `progress/plan_i18n.md` (middleware compuesto next-intl+Supabase, `TransitionLink` enchufa la navegación de next-intl por debajo, feed RSS por locale; riesgos: proxy compuesto / VT×next-intl / setRequestLocale+generateStaticParams). Inventario: `progress/explore_i18n_surface.md`.
- **Split:** 56 = fundación (routing+middleware+provider+navegación+selector) + chrome traducido + metadata global. 57 = traducir el resto + fechas/plurales ICU + SEO por ruta + hreflang/sitemap/feed + páginas legales en ambos idiomas.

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

**56 features en `done`** (53 → `9ab37ce`; 54+55 → `d042444`; **56 pendiente de commit**). **57 `pending`** (i18n resto, XL).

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
