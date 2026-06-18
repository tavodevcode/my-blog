# Implementación — Feature 56 `i18n_foundation_chrome` (fases A1+A2)

> Fundación de i18n con next-intl + rutas `[locale]` (`/es` por defecto + `/en`),
> middleware compuesto, navegación locale-aware, selector de idioma y chrome
> traducido. Estado: **`in_progress`** (pendiente de review). 57 sigue `pending`.

## 1. next-intl: versión y verificación de compatibilidad

- Instalado **`next-intl@4.13.0`** (`pnpm add next-intl@4.13.0`). Confirmado contra el
  paquete instalado: `peerDependencies.next: "...^16.0.0"` y `react: "...^19.0.0"` →
  compatible con Next **16.2.9** + React **19.2.4**. Latest del registro = 4.13.0.
- Dependencia JUSTIFICADA por decisión del usuario (multi-idioma con next-intl). Es la
  ÚNICA dependencia nueva (más sus transitivos; pnpm añadió `@parcel/watcher`/`@swc/core`
  a `allowBuilds` en `pnpm-workspace.yaml` automáticamente al instalar).
- APIs verificadas en el paquete instalado: `defineRouting`, `createNavigation`,
  `getRequestConfig`, `hasLocale`, `NextIntlClientProvider`, `setRequestLocale`,
  `getTranslations`/`useTranslations`, `useLocale`, `createMiddleware`,
  `createNextIntlPlugin`, `getPathname`, `useFormatter`/`getFormatter`, `getLocale`.

## 2. Convención de fichero Next 16.2.9: `middleware.ts` vs `proxy.ts`

Verificado **empíricamente en `node_modules/next` 16.2.9** (más fiable que la doc web,
refleja exactamente la versión del repo):

- `node_modules/next/dist/build/index.js`:
  `warnOnce('The "middleware" file convention is deprecated. Please use "proxy" instead.
  Learn more: https://nextjs.org/docs/messages/middleware-to-proxy')`.
- `node_modules/next/dist/lib/constants.js`: existen `MIDDLEWARE_FILENAME='middleware'` y
  `PROXY_FILENAME='proxy'`; el de proxy es el recomendado.
- `setup-dev-bundler.js`: tener AMBOS `middleware.ts` y `proxy.ts` lanza error
  ("Please use ./proxy only").
- `get-page-static-info.js`: el fichero debe exportar la función como **default o named
  `proxy`** ("previously called middleware").

**Decisión:** renombrar `src/middleware.ts` → **`src/proxy.ts`** con función `proxy`
(estandarizamos en la convención no deprecada de Next 16). Verificado en `pnpm build`:
la salida lista `ƒ Proxy (Middleware)`.

## 3. Archivos de fundación i18n (A1)

- `src/i18n/routing.ts` — `defineRouting({ locales:['es','en'], defaultLocale:'es',
  localePrefix:'always', localeDetection:false })`.
- `src/i18n/navigation.ts` — `createNavigation(routing)` → `Link`, `redirect`,
  `usePathname`, `useRouter`, `getPathname`.
- `src/i18n/request.ts` — `getRequestConfig` con `hasLocale` + import dinámico
  `../../messages/${locale}.json`.
- `src/i18n/server-redirect.ts` — helper `localizedPath(locale, path)` (ver §5).
- `next.config.ts` — `createNextIntlPlugin()` envuelve el config existente (sin tocar
  `images` de f42/f43).
- `messages/es.json` + `messages/en.json` — namespaces del chrome + metadata global +
  estados (mismas claves en ambos; el test de render usa ambos).

## 4. Restructura de rutas bajo `[locale]/`

- **Movidos** (con `git mv`, historial preservado) bajo `src/app/[locale]/`: los grupos
  `(main)` (incl. `(home)`), `(auth)`, `(editor)`, y `auth/recovery/route.ts`.
- `src/app/[locale]/layout.tsx` (NUEVO): `<html lang={locale}>` + fuentes (next/font) +
  `data-theme` (cookie, SSR sin flash f30) + skip-link traducido +
  `NextIntlClientProvider` + `TransitionRouterProvider`; `generateStaticParams` →
  `routing.locales`; `generateMetadata` con `getTranslations('metadata.global')` +
  `metadataBase`; `setRequestLocale(locale)` antes de cualquier `getTranslations`;
  `hasLocale(...) ? : notFound()` para locales inválidos.
- `src/app/layout.tsx` (root) → **passthrough** (`return children`); el `<html>/<body>`
  vive en `[locale]/layout`.
- **`/` → `/es`**: lo provee el proxy de next-intl (`localePrefix:'always'`). Verificado
  por curl: `GET / → 307 → /es`.
- **No-movidos** (nivel app): `sitemap.ts`, `robots.ts`, `feed.xml/route.ts`, `favicon`,
  `globals.css` (import movido a `[locale]/layout`). Su localización es f57; siguen
  funcionando (sitemap emite rutas sin prefijo que redirigen; feed raíz intacto).

### not-found / error por locale (gotcha resuelto)

Hubo un fallo REAL (no flake) detectado en E2E (`not-found.spec:30`): bajo carga, una URL
sin match dentro de `/es` mostraba **2 `<footer>`** + el dev overlay
**"Missing `<html>` and `<body>` tags in the root layout"**. Causa: con el root layout
passthrough (sin `<html>`), cuando una URL caía al not-found/error **raíz** (fuera de
`[locale]`), faltaba el documento. Solución (replica el patrón f32 adaptado a `[locale]`):

- `src/app/[locale]/(main)/not-found.tsx` (movido) — **solo contenido**; el `(main)/layout`
  aporta el chrome **una sola vez** (cubre tanto `notFound()` programático como URLs sin
  match dentro de `/es`). Se **eliminó** un `[locale]/not-found.tsx` con chrome propio que
  duplicaba el Footer.
- `src/app/not-found.tsx` (raíz) — **aporta su propio `<html>/<body>` + fuentes +
  `NextIntlClientProvider` (es)**; red de seguridad para URLs sin locale (el proxy las
  redirige a `/es`, así que casi nunca se alcanza).
- `src/app/error.tsx` → **`src/app/global-error.tsx`** — con `<html>/<body>` propio
  (patrón Next para errores a nivel root cuando el root layout no tiene html) + provider
  (locale derivado del pathname).
- `src/app/[locale]/error.tsx` (NUEVO) — error boundary del árbol localizado, dentro del
  `[locale]/layout` (ya con html+provider).

Verificado en producción: `/es/zzz → 404, 1 footer, <html lang="es">`; `/zzz → 307 → /es`.

## 5. Middleware compuesto (CRÍTICO)

`src/proxy.ts` encadena, fusionando cookies en cada rama:
1. `handleI18nRouting = createMiddleware(routing)` PRIMERO. Si devuelve **redirect**
   (`location` header) → se respeta y se corta (no se corre auth sobre una URL que va a
   cambiar). Un **rewrite** (`x-middleware-rewrite`) sí continúa a auth.
2. `updateSession(request)` (Supabase) sobre el path **ya prefijado**. Si auth redirige
   → gana auth, copiando las cookies de locale de `intlResponse` a `authResponse`. Si no
   → se fusionan las cookies de sesión sobre la respuesta (intl en rewrite, auth normal).
3. `matcher` excluye assets, rutas con punto y los handlers a nivel app (sitemap/robots/feed).

**Des/re-prefijado de auth** en `src/lib/supabase/middleware.ts`: nuevo `stripLocale(pathname)`
quita el prefijo de locale antes de comparar contra `PROTECTED_PREFIXES`/`AUTH_ROUTES`
(que siguen sin prefijo) y re-prefija los redirects → `redirectKeepingCookies(...,
'/${locale}/signin')` y `'/${locale}'`. Verificado por curl: `/es/dashboard → /es/signin`,
`/en/dashboard → /en/signin` (conserva locale). El int test `middleware.int.test.ts` se
actualizó a paths prefijados + caso `/en/dashboard → /en/signin` (8 tests verdes).

**Redirects de Server Actions/pages**: el `redirect` de `next-intl/navigation` pierde su
tipo `never` al destructurarlo de `createNavigation` (overload condicional), rompiendo el
type-narrowing de `profile`/`user` y exigiendo un `return`. Por eso uso el helper
`localizedPath(locale, path)` + el `redirect` **nativo** de Next (síncrono, `never`):
`redirect(localizedPath(await getLocale(), '/signin'))`. Aplicado en auth/posts/settings/
engagement/follow actions y dashboard/library/settings/write/new-password pages, y en
`requestPasswordReset` (el `redirectTo` del correo → `/${locale}/new-password`) y en
`auth/recovery/route.ts` (`/${locale}/new-password` con el locale del segmento).

## 6. Navegación locale-aware (CRÍTICO — f51/f28/f54 + VT)

- `TransitionLink` → `import { Link } from '@/i18n/navigation'` (los 24 call-sites no
  cambian sus hrefs; el prefijo lo añade next-intl).
- `TransitionRouterProvider` → `usePathname`/`useRouter` de `@/i18n/navigation`. El
  `usePathname` de next-intl devuelve path **SIN** prefijo; es la dependencia del efecto
  que cierra la VT + enfoca el `<h1>` (f28) + resetea scroll (f54) — cambia igual entre
  rutas lógicas distintas. **Para la detección same-page (f51)** la comparación usa
  `window.location.pathname` (CON prefijo) en AMBOS lados (homogéneo con
  `resolveTargetPathname`, que resuelve con `window.location.href`); mezclar uno con
  prefijo y otro sin él rompería las tabs `?feed=`/`?tab=`. Nuevo helper
  `currentBrowserPathname()`.
- `top-nav`/`mobile-nav`/`tab-bar` → `usePathname` de `@/i18n/navigation` para el
  active-state (los `NAV_ITEMS`/`MENU_ITEMS`/tabs sin prefijo matchean sin tocarlos).
- **Fix del TimeoutError** (descubierto en E2E): añadido `transition.updateCallbackDone.catch(()=>{})`
  (la promesa del callback de la VT, que sin catch propaga `TimeoutError: Transition was
  aborted` como unhandledRejection → dev overlay) + una red de seguridad `safetyRef`
  (timer 1500ms, < 4s del navegador) que resuelve la promesa colgada si el commit del
  router de next-intl tarda bajo carga. No altera el caso normal (el efecto cierra antes).

**Verificación f51/f28/f54 + VT** (unit del provider, 18 tests verdes; E2E
`view-transitions.spec` y `home.spec`/`mobile-extended.spec`):
- VT entre rutas distintas cierra y enfoca el `<h1>` (f28: `a11y-seo:21` verde aislado).
- Reset de scroll cross-route (f54: `view-transitions:42` verde) — anclado a `transition.ready`.
- Tabs same-page `?feed=`/`?tab=` NO abren VT ni saltan scroll (f51: provider test
  "same-pathname NO resetea" + `home.spec` feed tabs verdes).
- Ancla same-page `#latest` sin TimeoutError (`view-transitions:69` verde).

## 7. Selector de idioma

`src/components/ui/language-switcher.tsx` (`'use client'`): segmented control "ES | EN"
tipo píldora. **Sin frame Pencil** (extensión fuera del diseño, como UserMenu/ThemeToggle);
estilado con **tokens existentes** idénticos a `theme-toggle.tsx` (`border-border-subtle`,
`bg-surface-secondary`, `bg-surface-card`, `text-accent-text`, `text-text-muted`,
`shadow-(--shadow-toggle-knob)`, `rounded-full`) — verificado que los 7 tokens existen en
`globals.css` (cero hex nuevo). Cambia el locale conservando la ruta vía
`router.replace(pathname, { locale })` del router de next-intl, **FUERA** de la View
Transition (navegación dura del prefijo, no cuelga la VT). Colocado en TopNav (desktop)
+ MobileNav. Accesible: `role=group` + `aria-pressed` + `aria-label`. Unit: 4
tests (activo marca aria-pressed, replace con locale correcto, no-op en el activo).
**Ubicación mobile corregida tras review — ver §12.**

### Fidelidad visual del selector

Protocolo MCP-preview NO aplica: el control es una extensión SIN frame Pencil (mismo
criterio documentado para UserMenu f37 y los menús de f53). "Fidelidad" = consistencia con
el ThemeToggle (pareja de píldoras en la barra) y uso exclusivo de tokens del design
system. Verificado por curl que el render lleva los botones `aria-label="Español"`/`"Inglés"`.

## 8. Chrome traducido + metadata global (A2)

Externalizado a `messages/{es,en}.json` y cableado con `useTranslations` (client) /
`getTranslations` (server síncrono): **TopNav** (nav links, search pill, sign-in/get-started/
write, landmark), **MobileNav** (menú, open-menu, search, sign-in), **Footer** (help/privacy/
terms/rss, copyright con `{year}`), **UserMenu** (account-menu-for `{name}`, dashboard/library/
settings/sign-out, landmark), **TabBar** (home/search/library/profile/write), **skip-link**
(`a11y.skipToContent`). **Metadata global**: `[locale]/layout` `generateMetadata` con
`siteName`/`siteDescription`. `site.ts` `SITE_NAME='gusblog'` se mantiene (marca);
`SITE_DESCRIPTION` se conserva como constante (se consume vía mensajes en el layout; el resto
de SEO por ruta es f57). Verificado por curl: `/es` → Historias/Temas/Autores/Acerca de/
Saltar al contenido; `/en` → Stories/Topics/Authors/About/Skip to content; `<html lang>` ok.

**NO traducido en A1+A2** (es f57, queda hardcodeado en inglés): cards, lector, formularios
(signin/signup/settings/write), mensajes de error de Server Actions, empty states, contenido
del 404/error, páginas legales, fechas/plurales.

## 9. Tests

- **Helper de render** `src/test/render-intl.tsx`: `renderWithIntl(ui, {locale})` envuelve
  con `NextIntlClientProvider` + messages (es por defecto).
- **vitest.config.ts**: `server.deps.inline: [/next-intl/, /use-intl/]` (next-intl importa
  `next/navigation` y pnpm no lo hoistea en su dir → vitest fallaba al resolverlo).
- **vitest.setup.ts**: mock global de `@/i18n/navigation` (Link → `<a href>` plano sin
  prefijo; `usePathname`/`useRouter`/`redirect`/`getPathname` stubs) para desacoplar los
  componentes que solo navegan; mock de `getLocale` (→ 'es') de `next-intl/server` para los
  redirects de actions/pages sin request context; mock de `next/font/google` (lo procesa el
  plugin de Next en build, no importable en vitest) para los componentes que aportan `<html>`.
  Los tests que necesitan comportamiento real (provider VT, nav active-state, selector)
  definen su propio `vi.mock`, que tiene prioridad.
- **Unit actualizados**: chrome (top-nav/mobile-nav/tab-bar/footer/user-menu) a
  `renderWithIntl` + strings en español + mock controlable de `@/i18n/navigation`;
  provider (mock `@/i18n/navigation` + reset de `window.location`); write-editor,
  (main)/layout, styleguide, not-found raíz, las pages con redirect (`/es/signin`),
  global-error; nuevos: language-switcher, `[locale]/error`. **842 unit verdes (140 files)**.
- **E2E** (alcance del cambio de rutas): los **25 specs** pasan al esquema `/[locale]`
  (`goto`/`waitForURL`/`toHaveURL` literales → `/es/...`; selectores `a[href^="/post/"]` →
  `a[href*="/post/"]`; regex de URL des-ancladas del inicio; strings de **chrome** →
  español distinguiendo por ROL — `link`/`menuitem`/`navigation`/`menu` del nav = chrome
  traducido, `button`/`heading`/`tab` de pantalla = inglés). Reversiones cuidadas donde el
  script tradujo de más (toggle de auth `Sign in`, CTA del 404 `Search stories`, empty state
  del feed `Sign in` — todos PANTALLA, inglés).

## 10. Resultado de los gates

`./init.sh` (rápido) → **VERDE**: lint, typecheck, tokens (cero hex fuera de globals.css),
**842 unit / 140 files**.

`./init.sh --full`:
- Lint, typecheck, unit, **Supabase status**, **test:int** (181 tests), **build de
  producción**: **VERDES**.
- **E2E**: la suite completa pasa **128 / 0** con `--workers=3`
  (`playwright test --workers=3`); 34 skipped son `test.skip` intencionales por viewport.
  Con el paralelismo por defecto (8 workers), cada corrida del `--full` deja **~1 flake
  aleatorio** (p. ej. `mobile-extended:78`, `write:36`, `a11y-seo:21`) que **PASA aislado**
  (`--workers=1`) — es la deuda de paralelismo/compilación on-demand de turbopack en dev ya
  documentada en `progress/current.md` (`mobile-extended.spec.ts:76`, `engagement.spec.ts:25`,
  `dashboard.spec.ts:105`, `a11y-seo.spec.ts:21`), NO una regresión de esta feature. El
  ÚNICO fallo REAL detectado (not-found duplicado / "missing html/body") se ARREGLÓ (§4).

## 11. Archivos

**Creados:** `src/i18n/{routing,navigation,request,server-redirect}.ts`, `src/proxy.ts`,
`src/app/[locale]/layout.tsx`, `src/app/[locale]/error.tsx` (+test),
`src/components/ui/language-switcher.tsx` (+test), `src/test/render-intl.tsx`,
`messages/{es,en}.json`.

**Movidos:** grupos `(main)`/`(auth)`/`(editor)` + `auth/recovery` → `src/app/[locale]/…`;
`src/middleware.ts` → `src/proxy.ts`; `src/app/error.tsx`(+test) → `src/app/global-error.tsx`(+test).

**Editados:** `next.config.ts`, `vitest.config.ts`, `vitest.setup.ts`, `src/app/layout.tsx`
(passthrough), `src/app/not-found.tsx`(+test) (html/body propio), `src/lib/supabase/middleware.ts`
(+ `middleware.int.test.ts`), `src/components/ui/transition-link.tsx`,
`src/components/providers/transition-router-provider.tsx`(+test),
`src/components/layout/{top-nav,mobile-nav,footer,user-menu,tab-bar}.tsx`(+tests),
`src/lib/actions/{auth,posts,settings,engagement,follow}.ts`,
`src/app/[locale]/(main)/{dashboard,library,settings}/page.tsx`,
`src/app/[locale]/(editor)/write/page.tsx`(+test), `src/app/[locale]/(auth)/new-password/page.tsx`(+test),
`src/app/[locale]/auth/recovery/route.ts`, `src/app/[locale]/(main)/{layout,styleguide,not-found}.test.tsx`;
los **25 `e2e/*.spec.ts`**; `pnpm-workspace.yaml` (auto por `pnpm add`).

**Eliminado:** `[locale]/not-found.tsx` con chrome propio (duplicaba Footer).

## 12. Fix tras review — reubicación del selector mobile (2026-06-18)

**Review `progress/review_i18n_foundation_chrome.md` = REJECTED por 1 defecto real:** el
`LanguageSwitcher` se había colocado en el cluster derecho de la barra superior de la
MobileNav (junto al ThemeToggle). A 390px la barra de PvN67 ya está a tope
(☰ | logo centrado `absolute left-1/2` | theme+search+avatar) y el 4º control inline
**solapaba ~69px el wordmark `gusblog`** (medido en vivo: cluster x=154→374 cubriendo el
wordmark 177→246), dejándolo ilegible. Rompía la fidelidad del frame Mobile Nav `PvN67` y
la acceptance de la f21. Pasó el gate verde porque ningún test comprobaba el no-solape.

**Fix aplicado (NADA más del trabajo cambia; el selector de DESKTOP/TopNav queda igual):**

1. **`src/components/layout/mobile-nav.tsx`** — sacado el `<LanguageSwitcher/>` del cluster
   derecho → la barra superior vuelve a ser **FIEL a PvN67**: ☰ | logo | theme+search+avatar,
   sin cambios respecto al estado aprobado en f30. (El theme toggle sigue rozando ~4px la
   cola de "gusblog", status quo aprobado desde f30, wordmark legible.)
   El selector se reubica **DENTRO del menú/drawer de la hamburguesa**, en una fila al fondo
   etiquetada `Idioma  [ES|EN]` tras un separador, **visible para usuario anónimo Y
   autenticado** (fuera del bloque `user === null`). Es el sitio natural del control de
   idioma en mobile y lo que el plan §8 especificaba. El `<LanguageSwitcher>` no se modifica:
   conserva `role=group` + `aria-pressed` + `aria-label`, teclado, locale activo y la paridad
   es/en. Nueva clave i18n `mobileNav.language` en `messages/{es,en}.json` (paridad 43=43).

2. **`src/components/layout/mobile-nav.test.tsx`** — +3 tests: (a) cerrado el menú, el grupo
   `Idioma` NO está en la barra; (b) abierto, el grupo `Idioma` etiquetado vive dentro del
   `menu` para usuario autenticado; (c) ídem para anónimo. (Mock del `LanguageSwitcher` a un
   `role=group aria-label=Idioma` para afirmar ubicación sin arrastrar next-intl.)

3. **Guard anti-regresión E2E** en **`e2e/mobile-core.spec.ts`** (project `mobile-390`,
   `test.skip` en desktop): a 390px en `/es` mide bounding boxes — el wordmark `gusblog`
   queda **disjunto** del botón de menú (overlap=0) y su solape con el contenedor del cluster
   derecho es **< 16px** (fix ≈4px; el defecto daba ≈69px) → falla si vuelve el solape;
   además verifica **cero scroll horizontal** y que el selector ES|EN **NO** está inline en
   la barra pero **SÍ es alcanzable** dentro del menú y cambia el locale (`/es`→`/en`).
   Verificado **red↔green**: re-añadiendo el selector a la barra el guard falla en la
   aserción de geometría (overlap 68.7 > 16); con el fix, pasa.

**Fidelidad visual:** el protocolo MCP-pencil no estuvo disponible en esta sesión (mismas
tools ausentes que reportó el reviewer); el frame `PvN67` lo leyó el leader y describió la
barra autoritativa (☰ | logo | theme+search+avatar, sin selector inline). Verificado contra
esa spec por **preview real a 390px**: `progress/f56_mobile_bar_fixed.png` (barra fiel, logo
legible, sin selector inline) y `progress/f56_mobile_menu_lang.png` (menú con la fila
`Idioma [ES|EN]`, ES activo).

**Gates tras el fix:** `./init.sh` VERDE (**845 unit / 140 files**, +3 del menú/guard).
`./init.sh --full` **VERDE, exit 0** (`/tmp/init_full_f56fix.log`): lint/tsc/unit/int/build
todos OK; **E2E 129 passed / 0 failed / 35 skipped** (`/tmp/gusblog_e2e.log`), el guard
`mobile-core.spec.ts:84` verde en `mobile-390` sin retries. Cero hex fuera de globals.css.
**Feature sigue `in_progress`** → vuelve a review.

**Archivos del fix:** editados `src/components/layout/mobile-nav.tsx`(+`.test.tsx`),
`messages/{es,en}.json`, `e2e/mobile-core.spec.ts`. Capturas nuevas:
`progress/f56_mobile_bar_fixed.png`, `progress/f56_mobile_menu_lang.png`.
