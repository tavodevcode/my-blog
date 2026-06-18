# Review — feature 56 `i18n_foundation_chrome` (fases A1+A2)

**Veredicto:** REJECTED

> Motivo único: **colisión de layout en el chrome móvil (390px)** — el
> `LanguageSwitcher` (ES|EN) se solapa con el logo `gusblog` centrado, en `/es` y
> `/en`. Es un defecto real y reproducible (medido por bounding boxes, no
> impresión). TODO lo demás (gate `--full` verde, setup, rutas, proxy, navegación,
> chrome traducido, convenciones) está correcto. El arreglo es acotado.

---

## Resultado de gates

- `./init.sh --full` → **VERDE, exit code 0** (log `/tmp/init_full_f56.log`):
  - 1-4 entorno/feature_list OK · 5 cero-hex OK · 6 lint OK · 7 typecheck OK
  - 8 unit **842 passed / 140 files** · 9 Supabase up · 10 int OK · 11 build prod OK
  - **12 E2E verdes** con `workers=3 + retries=1` (estabilización del gate fijada por
    el leader; verificado, no es hallazgo). Sin fallos reales que el retry enmascare.
- Verificación runtime adicional (dev server, curl):
  - `GET /` → 307 → `/es` ✓
  - `/es` → `<html lang="es">`; `/en` → `<html lang="en">` ✓
  - `/es/dashboard` → `/es/signin`; `/en/dashboard` → `/en/signin` (locale preservado) ✓
  - `/es/zzz` → 404 con **1 footer** y `<html lang="es">` (gotcha de chrome duplicado
    resuelto: documento válido, chrome único) ✓
  - Sin `console.log` de debug en `src/` (los `console.error` de los error boundaries
    son el patrón oficial de Next) ✓

---

## Checklist de acceptance (feature_list.json id 56)

> El acceptance de la entrada 56 es genérico (setup + tests + `./init.sh` verde + sin
> regresiones de UI). Lo desgloso contra los 8 puntos de validación del contrato.

- **A1 Gate (`./init.sh --full` fiable con workers=3)**: **PASS** — verde, exit 0
  (log citado arriba). E2E 12/12 bloque OK.
- **A2 Setup next-intl**: **PASS** —
  - `package.json:21` `next-intl: "4.13.0"`; lock con `next-intl@4.13.0(...)`.
  - `src/i18n/routing.ts:7-15` `locales:['es','en']`, `defaultLocale:'es'`,
    `localePrefix:'always'`, `localeDetection:false`.
  - `src/i18n/navigation.ts:11-12` `createNavigation(routing)`;
    `src/i18n/request.ts:10-20` `getRequestConfig` + import dinámico de `messages/`.
  - `next.config.ts:82-84` `createNextIntlPlugin()` envuelve el config sin tocar images.
- **A3 Rutas [locale]**: **PASS** —
  - Grupos `(main)/(auth)/(editor)` + `auth/recovery` movidos bajo `src/app/[locale]/`
    (git mv, historial preservado).
  - `src/app/[locale]/layout.tsx`: `<html lang={locale}>` (`:81`), `setRequestLocale`
    (`:70`), `generateStaticParams` → `routing.locales` (`:30-32`),
    `hasLocale(...)?:notFound()` (`:66`), provider + TransitionRouterProvider (`:89-91`).
  - `src/app/layout.tsx` passthrough (`return children`).
  - `/`→`/es` verificado (307). `not-found`/`error` por locale sin duplicar chrome:
    `[locale]/(main)/not-found.tsx` solo-contenido; `app/not-found.tsx` raíz con
    `<html>/<body>` propio; `app/global-error.tsx` + `[locale]/error.tsx`. (404 = 1 footer.)
- **A4 Middleware compuesto (`src/proxy.ts`)**: **PASS** —
  - Rename `middleware.ts`→`proxy.ts`, función `proxy` (`src/proxy.ts:14`); auth E2E pasa.
  - Orden: i18n primero (corta si `location`, `:22-24`); `updateSession` después
    sobre path prefijado (`:27`); fusión de cookies en cada rama (`:31-41`).
  - `src/lib/supabase/middleware.ts:25-31` `stripLocale` des-prefija para comparar
    `PROTECTED_PREFIXES`/`AUTH_ROUTES` y re-prefija redirects
    (`/${locale}/signin` `:85`, `/${locale}` `:89`). Verificado por curl (locale preservado).
  - Redirects de actions/pages: `localizedPath()` + `redirect` nativo (`auth.ts:48,124…`);
    `recovery/route.ts:27` usa el locale del segmento.
- **A5 Navegación + VT**: **PASS** —
  - `transition-link.tsx:5` y `transition-router-provider.tsx:5` usan `@/i18n/navigation`;
    `top-nav`/`mobile-nav`/`tab-bar` igual para el active-state. Cero `next/link` suelto;
    el único `useRouter` de `next/navigation` es `back-button.tsx` (`router.back()`,
    history, locale-agnóstico → correcto).
  - f51 (same-page compara `window.location.pathname` con prefijo en ambos lados,
    `:343-348`), f28 (foco al `<h1>` `preventScroll`), f54 (reset scroll cross-route
    anclado a `transition.ready` `:296-302`), y fix del `TimeoutError`
    (`updateCallbackDone.catch` `:390` + safety 1500ms `:408-412`): presentes y
    **verificados verdes en la suite E2E** del `--full`.
  - Selector: `language-switcher.tsx:39` `router.replace(pathname,{locale})` FUERA de la
    VT; en TopNav+MobileNav. Conserva la ruta (verificado en desktop, ver fidelidad).
- **A6 Chrome traducido + messages**: **PASS (contenido)** —
  - TopNav/MobileNav/Footer/UserMenu/TabBar + skip-link vía `useTranslations`;
    metadata global (`[locale]/layout.tsx:34-54`).
  - `messages/{es,en}.json` bien formados; **paridad de claves verificada: 42 = 42, 0
    diffs** (script profundo). Helper `src/test/render-intl.tsx` con
    `NextIntlClientProvider`.
  - Nota (no bloqueante): NO existe el test de paridad de claves que el plan
    (§9.2/§11.11) recomendaba "desde A2". El acceptance no lo exige y la paridad hoy es
    correcta, pero conviene añadirlo en f57 para blindar runtime.
- **A7 Conventions/architecture**: **PASS** —
  - Cero hex fuera de globals.css (gate 5). TS estricto + neostandard limpios (gates 6-7).
  - **Dependencias**: contra el ÚLTIMO COMMIT (`d042444`, baseline real del worktree) el
    diff de `package.json` añade SOLO `next-intl@4.13.0` (+ transitivo
    `next-intl-swc-plugin-extractor`). (Las `lucide-react`/`react-markdown`/`remark-gfm`/
    `vitest-axe` que aparecen en el diff vs `main` son de features previas, NO de f56 —
    `main` es solo el scaffold.) Sin cambios de esquema Supabase.
- **A8 Tests**: **PASS (funcional) con reserva** — helper y mocks razonables; 25 E2E
  migrados a `/[locale]` ejercitan flujos reales (auth con prefijo, VT, tabs); unit del
  chrome afirman español. **Reserva**: ningún test (unit ni E2E) cubre la disposición del
  `LanguageSwitcher` en el chrome móvil → por eso la colisión (abajo) pasó el gate verde.

---

## Fidelidad visual (feature de UI)

**DESVIACIONES (bloqueante)**

Protocolo: el `.pen` se lee solo vía MCP `pencil`, que **no está disponible/conectado en
esta sesión** (las tools `get_screenshot`/`get_editor_state` responden "No such tool
available"; el `.pen` está cifrado y no es legible de otra forma). No pude traer el frame
de referencia. La verificación se hizo por **píxeles del preview real** + **geometría
(bounding boxes)**, que es suficiente para detectar la rotura de layout.

- **Desktop 1440 (`/es` y `/en`) — APROBADA.** Frame TopNav `wcsxw`/Home `ogQAa`.
  Capturas `progress/f56_es_desktop_nav.png`. El chrome conserva la composición
  aprobada en f3/f30: logo Playfair, NAV con squiggle activo bajo Historias/Stories,
  Search Pill, **LanguageSwitcher ES|EN** + ThemeToggle (pareja de píldoras coherente),
  botones crayon Iniciar sesión/Empezar. El selector marca el locale activo (ES en /es,
  EN en /en) y conserva la ruta. Clearance del selector respecto al Search Pill = 16px.
  Strings largos en español ("Acerca de", "Iniciar sesión") caben sin desbordar. Sin
  desviaciones evidentes.

- **Mobile 390 (`/es` y `/en`) — DESVIACIÓN: colisión logo ↔ selector.** Frame Mobile
  Nav `PvN67` (logo centrado y sin obstrucción). Captura `progress/f56_mobile_recheck.png`.
  El `LanguageSwitcher` se añadió al cluster derecho de la barra
  (`mobile-nav.tsx:163-165`) junto al ThemeToggle, mientras el logo es
  `absolute left-1/2 -translate-x-1/2` (`:152-161`). A 390px el cluster derecho es lo
  bastante ancho como para extenderse a la izquierda por encima del logo. Medido en vivo:
  - LOGO `gusblog`: x = 154.6 → **257.4** (span horizontal, centrado).
  - LanguageSwitcher (ES|EN): x = **176.3 → 250.0**.
  - El selector cae **dentro del span del logo** (176–250 ⊂ 154–257): se solapan ~81px.
    El pill ES|EN se dibuja **sobre** el wordmark "gusblog" → ambos quedan ilegibles
    (`OVERLAP=true` confirmado en /es y /en).
  - Es regresión de fidelidad del Mobile Nav (`PvN67`) y de la acceptance de la f21
    (`mobile_core`: nav móvil fiel a su frame a 390px). El gate quedó verde porque ningún
    E2E/RTL asegura no-solape entre logo y selector (la afirmación del implementer
    "verificado por curl que lleva los botones" comprueba presencia en DOM, no layout).

---

## Cambios requeridos (para pasar a APPROVED)

1. **Resolver la colisión logo ↔ LanguageSwitcher en el chrome móvil (`<768px`)**, en
   `src/components/layout/mobile-nav.tsx`. El logo está `absolute left-1/2`
   (`:152-161`) y el selector vive en el cluster derecho (`:164`). Opciones válidas
   (elige una, la que respete mejor el frame `PvN67`):
   - (a) Mover el `LanguageSwitcher` **al panel del menú móvil** (junto a/encima de los
     items), que es además lo que el plan §8 especificaba ("dentro del panel de menú");
     deja la barra superior con el footprint original ya aprobado en f21/f30.
   - (b) Si se mantiene en la barra: dejar de centrar el logo en absolute a 390px (logo
     en flujo, p. ej. en el cluster izquierdo junto al menú) y/o reducir el footprint del
     cluster derecho para que NO invada el span del logo.
   El criterio de cierre: a 390px, en `/es` y `/en`, el wordmark "gusblog" queda
   **sin solape** con el selector (bounding boxes disjuntos) y legible.

2. **Cubrir la disposición con una prueba** que habría atrapado esto (para que no
   regrese): bien un E2E a 390px que afirme que el logo y el `[role=group][aria-label]`
   del selector no se solapan (boundingBox disjuntos), bien un assert de layout
   equivalente. (El defecto pasó el gate justamente por la ausencia de esta cobertura.)

### Recomendación menor (no bloqueante, puede ir en f57)
- Añadir el **test de paridad de claves** `es.json`/`en.json` (`Object.keys` profundas)
  que el plan recomendaba desde A2. Hoy la paridad es correcta (42=42) pero el test la
  blinda contra futuras claves huérfanas que rompen en runtime al cambiar de idioma.

---

## Evidencia (capturas guardadas para el record)
- `progress/f56_es_desktop_nav.png` — TopNav desktop /es (APROBADO).
- `progress/f56_mobile_recheck.png` — MobileNav /es 390px con la colisión (RECHAZO).

VERDICT: REJECTED

---

## Re-review (2026-06-18)

**Alcance:** verificación FOCALIZADA del único bloqueo de la review previa (solape
`LanguageSwitcher` ES|EN ↔ logo `gusblog` en la MobileNav a 390px, frame `PvN67`) +
confirmación de cero regresiones por el fix. El resto de la f56 ya estaba aprobado y NO
se re-revisa.

### 1. Gate `./init.sh --full` → VERDE, exit 0
Log `/tmp/init_full_f56_rereview.log` · e2e `/tmp/gusblog_e2e.log`:
- 1-7 entorno/PM/base/feature_list/cero-hex/lint/typecheck OK.
- 8 unit **845 passed / 140 files** (+3 vs los 842 de la review previa: los del menú/guard).
- 9 Supabase up · 10 int verdes · 11 build de producción OK.
- 12 **E2E: 128 passed / 0 failed / 35 skipped / 1 flaky** (`workers=3, retries=1`).
  - El ÚNICO flaky es `scheduled-publish.spec.ts:31` (`toHaveURL` por timing del
    post programado): falló intento 1 (5.4s) y **pasó en retry #1 (3.0s)**. No tiene
    relación con el chrome móvil ni con i18n; es la deuda de paralelismo ya documentada.
    Retry lo absorbe → gate verde legítimo (criterio del contrato: flake por retry = OK).
  - **0 fallos reales.**

### 2. Barra mobile fiel a PvN67 — CONFIRMADO
`src/components/layout/mobile-nav.tsx`:
- El cluster derecho (`:173-185`) es **ThemeToggle + Search + avatar/UserMenu** — **NO hay
  `LanguageSwitcher` inline**. La barra vuelve a ☰ | logo centrado | theme+search+avatar,
  como PvN67 (status quo aprobado desde f30).
- El selector ES|EN se reubicó **dentro del menú/drawer** de la hamburguesa (`:149-155`),
  fila `Idioma [ES|EN]` tras un separador, **fuera del bloque `user === null`** → alcanzable
  para anónimo Y autenticado.
- Accesibilidad intacta (el `<LanguageSwitcher>` no se tocó): `role=group` + `aria-label`
  (`language-switcher.tsx:44-45`), botones con `aria-pressed` + `aria-label` y estado de
  locale activo (`:53-59`); teclado por ser `<button>`. Clave i18n `mobileNav.language`
  añadida — **paridad es/en = 43 = 43, 0 diffs** (verificado con script de claves profundas).

### 3. El guard funciona — CONFIRMADO red↔green por el implementer y verde en este run
`e2e/mobile-core.spec.ts:84` (project `mobile-390`; `test.skip` en desktop):
- Mide `boundingBox()` reales a 390px: wordmark `gusblog` **disjunto** del botón de menú
  (`horizontalOverlap === 0`, `:100`) y solape con el contenedor del cluster derecho
  **< 16px** (`:120`, tolera solo el ~4px del theme toggle, status quo f30). El defecto
  daba ~70-81px → el guard **fallaría** si el solape volviera.
- Verifica **cero scroll horizontal** (`:121`).
- Afirma que el grupo `Idioma` **NO** existe con el menú cerrado (`toHaveCount(0)`, `:124`)
  y **SÍ** es alcanzable dentro del menú y cambia el locale `/es`→`/en` (`:127-131`).
- **Resultado en este run:** test #128 `[mobile-390]` **PASÓ en 683ms, sin retry**.

### 4. Sin regresiones por el fix — CONFIRMADO
- **Selector de DESKTOP intacto:** `top-nav.tsx:133` mantiene `<LanguageSwitcher/>` inline
  junto a `<ThemeToggle/>` (`:134`); el fix no tocó top-nav.
- **Scope del fix acotado:** solo `mobile-nav.tsx`(+`.test.tsx`), `messages/{es,en}.json`,
  `e2e/mobile-core.spec.ts`. proxy/middleware/navegación no se tocaron.
- **Navegación + VT verdes en este run:** f51 (feed tabs conservan scroll, `home.spec:65`),
  f54 (reset scroll cross-route, `view-transitions:42`), ancla same-page sin TimeoutError
  (`view-transitions:69`), VT interactiva (`view-transitions:24`) — desktop y mobile.
- **Middleware/auth verdes:** ruta protegida→/signin (`auth.spec:100`), nav refleja sesión
  (`auth.spec:8`); chrome traducido ejercitado por los specs por ROL (Móvil/Buscar
  historias/Perfil/Historias-Temas-Autores-Acerca de).
- **Mobile sin scroll horizontal** en públicas/auth/404 (`mobile-extended.spec` verde).

### Fidelidad visual (re-check)
**APROBADA** (el bloqueo de fidelidad de la review previa queda resuelto).
- Protocolo MCP-pencil: las tools `pencil` (`get_screenshot`/`get_editor_state`/`batch_get`)
  **siguen sin estar disponibles en esta sesión** (mismas ausentes que reportaron el
  reviewer previo y el implementer). No pude traer el frame canónico `PvN67`. La
  verificación se hizo por **comparación de píxeles antes/después + geometría automatizada**,
  que es evidencia más fuerte que una sola captura de preview:
  - `progress/f56_mobile_recheck.png` (estado RECHAZADO): el pill ES|EN se dibuja **sobre**
    el wordmark `gusblog` (letras "gus" tapadas) → ilegible. Es el defecto.
  - `progress/f56_mobile_bar_fixed.png` (FIX): barra ☰ | [pluma] gusblog | [theme][search]
    [avatar]; **`gusblog` plenamente legible**, sin pill encima. El theme toggle roza la
    cola de la "g" ~4px (status quo aprobado f30, dentro del umbral <16px del guard).
  - `progress/f56_mobile_menu_lang.png`: menú abierto con la fila `Idioma [ES|EN]` al fondo
    (ES activo, resaltado), tras Historias/Temas/Autores/Acerca de/Iniciar sesión/Empezar.
  - Composición resultante = la autoritativa de PvN67 (☰ | logo | theme+search+avatar, sin
    4º control inline), reforzada por el guard de geometría que corre en el navegador real.
- Desktop 1440 (`/es`/`/en`): sin cambios respecto a la review previa (selector inline junto
  al theme toggle, ya APROBADO).

### Checkpoints (re-verificados, solo los afectados por el fix)
- Barra mobile fiel a PvN67 (sin selector inline): **[x]**
- Selector ES|EN alcanzable y accesible para anónimo y autenticado: **[x]**
- Guard anti-solape + no-scroll-horizontal a 390px: **[x]** (verde sin retry, red↔green probado)
- Paridad de claves es/en con `mobileNav.language`: **[x]** (43 = 43)
- Sin regresiones (desktop selector, nav/VT, middleware, chrome traducido): **[x]**
- Gate `./init.sh --full` verde: **[x]** (exit 0; e2e 128/0, 1 flaky no relacionado absorbido)

**El bloqueo de la review previa está RESUELTO y nada regresó.**

VERDICT: APPROVED
