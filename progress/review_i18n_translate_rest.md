# Review — feature 57 `i18n_translate_rest`

**Veredicto:** APPROVED (tras re-review post-fix — ver seccion "Re-review (post-fix)" al final; el bloque original abajo era el REJECTED previo, conservado como historial)

Revisión INDEPENDIENTE (no se asume el informe del implementer). Gate corrido por
el reviewer sobre DB reseteada (`pnpm db:reset` verde). Verificación en vivo de
feeds/hreflang/JSON-LD/editor contra el build de producción (`pnpm start`, :3100).

---

## Resultado del gate (`./init.sh --full`) — corrido por el reviewer

**EXIT 0 — VERDE de punta a punta** (DB limpia):

| Bloque | Resultado |
|---|---|
| Tokens (cero hex fuera de globals.css) | OK |
| Lint (neostandard) | OK |
| Typecheck (tsc --noEmit) | OK |
| **Unit** | **858 passed / 141 files** |
| Supabase local | OK |
| Integración | OK |
| Build de producción | OK |
| **E2E (playwright, workers:3)** | **129 passed / 35 skipped / 0 failed** (1.6m) |

- El flake documentado `mobile-extended.spec.ts:78` ("con sesión: rutas protegidas
  sin scroll horizontal a 390px") **PASÓ** en mobile-390 (4.9s) en esta corrida
  limpia; no se reprodujo. No es regresión.
- **El gate verde NO es suficiente para aprobar**: hay 2 defectos reales de i18n
  que el gate no cubre porque sus tests están desactualizados o no existen (ver
  abajo). "Nunca apruebes con tests rojos" — pero tampoco se aprueba un criterio de
  aceptación incumplido solo porque ningún test lo vigila.

## Paridad de claves es↔en

**PASA.** 507 claves hoja en cada lado, conjuntos idénticos (`Only in ES: []`,
`Only in EN: []`). Coincide con lo declarado por el implementer.

---

## Criterios de aceptación — uno por uno

### 1. Sin strings hardcodeados visibles (cards/lector/forms/empty/404/error/loading/menús) — **PASA**
- Sweep propio de `aria-label`/`placeholder`/`title` literales y de texto JSX
  literal en `src/components/ui` y `src/app/[locale]`: **cero** hits reales (el único
  match de `aria-label="Publish date"` es un comentario JSX en
  `publish-date-picker.tsx:230`; el atributo real es `aria-label={t('trigger')}`).
- Componentes clave de f57 verificados con `t()`: write-editor, editor-toolbar,
  mobile-editor-toolbar, topic-tag-picker, cover-image-picker, publish-date-picker,
  theme-toggle, library-tabs, not-found-content, [locale]/error, global-error,
  6× loading.tsx, profile-skeleton, topic-skeleton, post-card, featured-story-card,
  story-row, post-article, clap/bookmark/follow, empty-state. Todos OK.
- E2E sin asserts de UI en inglés (sweep): limpio (único match es un aria-label en
  español con seed name "E2E Follower").
- **Observación menor (no bloquea):** el `<title>` de metadata de la 404
  (`[locale]/(main)/not-found.tsx:15` = `'Page not found — gusblog'`) y de `/write`
  (`(editor)/write/page.tsx:21`) quedan en inglés. No es UI de cuerpo visible (es el
  título de pestaña); el contenido renderizado de la 404 (`NotFoundContent`) SÍ está
  traducido. `/write` es ruta protegida fuera de indexación (decisión documentada).
  La 404 boundary tiene además la limitación conocida de Next para metadata async por
  locale. Aceptable como deuda menor, pero conviene anotarlo.

### 2. Errores de Server Actions en el locale del usuario — **PASA**
- Cero `return { error: '...' }` literales en `src/lib/actions`. Todos los visibles
  resuelven `getTranslations('errors.*')` (auth/posts/settings/engagement/follow).
- Los `-core` (engagement-core/follow-core/posts-core/settings-core) solo `throw`
  errores internos de DB (permitido) o devuelven códigos tipados (`reason`,
  `INVALID_PUBLISH_DATE_MESSAGE`) que el caller traduce — verificado: `posts.ts:208`
  mapea a `t('invalidPublishDate')`; `settings.ts` mapea `duplicate_username`. El
  string crudo del core nunca llega al usuario.

### 3. Fechas/números locale-aware + plurales ICU — **FALLA**
- Fechas: `format-date.ts` parametrizado por `Locale` (cero `'en-US'`); call-sites
  `publish-date-picker`, `write-editor`, `story-meta` pasan el locale. OK.
- Plurales ICU correctos en es y en (verificado en messages):
  `cards.readingTime` "1 min de lectura"/"5 min de lectura"; `cards.claps`
  "1 aplauso"/"2 aplausos"; `cards.bookmarks` "1 guardado"/"2 guardados";
  `forms.write.words` "1 palabra"/"2 palabras". El helper casero `pluralize` fue
  eliminado; `story-meta.ts` arma la meta con claves ICU. OK.
- **DEFECTO REAL:** `src/components/ui/stat-card.tsx:25` sigue con
  **`value.toLocaleString('en-US')`** hardcodeado. El criterio exige "números
  formateados por locale (no 'en-US' hardcodeado)" y el plan (current.md:60, plan_i18n
  §6.1) lista `stat-card` EXPLÍCITAMENTE como call-site a corregir. El archivo NO se
  tocó en esta feature (último cambio: f28). Es **user-visible**: el Writer Dashboard
  muestra cifras grandes (su propio test `stat-card.test.tsx:15` afirma `'12,418'`),
  así que en `/es` un valor de claps/bookmarks se ve con coma inglesa ("12,418") en
  vez del separador español ("12.418"). El test (que lockea `'12,418'`) está
  desactualizado y por eso el gate no lo detecta.

### 4. SEO: generateMetadata localizado por ruta con hreflang + canonical; sitemap; feed por locale; JSON-LD inLanguage — **FALLA**
- Helper `src/lib/seo/alternates.ts` correcto (canonical localizado + languages es/en
  vía `getPathname`) y usado por home/auth(5)/settings/authors/topics/about/help/
  privacy/terms/library/dashboard/search. OK.
- `sitemap.ts`: una entrada por ruta lógica con URL `/es/...` + `alternates.languages`
  es/en vía `getPathname`. OK. Robots con prefijos. `a11y-seo.spec.ts:80/88`:
  sitemap.xml y robots.txt → 200, OK.
- **Feed por locale (verificado EN VIVO contra el build):**
  - `/feed.xml` → **307** → `/es/feed.xml`. OK.
  - `/es/feed.xml` → `<language>es</language>`, **well-formed** (xmllint). OK.
  - `/en/feed.xml` → `<language>en</language>`, **well-formed**. OK.
  - `<item>` links prefijados por locale (`/es/post/...` vs `/en/post/...`). OK.
    (El `<title>` del canal es "gusblog" en ambos = marca `SITE_NAME`, por diseño; la
    `<description>` sí se traduce.)
- **JSON-LD inLanguage (en vivo):** `/es/post/...` → `"inLanguage":"es"`;
  `/en/post/...` → `"inLanguage":"en"`. `<html lang>` = es/en por locale. OK.
- **post/[slug] (en vivo):** emite `<link rel="alternate" hrefLang="es"...>` +
  `hrefLang="en"` y `canonical` localizado (`/es/post/...`). OK.
- **DEFECTO REAL:** `author/[username]/page.tsx:33` y `topic/[slug]/page.tsx:34`
  emiten **solo `alternates: { canonical: url }`, SIN `languages` (hreflang)**, y el
  canonical es **locale-less**: `absoluteUrl('/author/'+username)` →
  `https://site/author/mayalinde` (sin prefijo `/es`). Verificado EN VIVO:
  - `/es/author/mayalinde` → **0** tags `hreflang`; canonical = `.../author/mayalinde`.
  - `/es/topic/craft` → **0** tags `hreflang`; canonical = `.../topic/craft`.
  - (contraste) `/es/post/...` y `/es` (home) → 2 `hreflang` cada uno.
  El criterio exige "generateMetadata localizado por ruta con hreflang
  (alternates.languages es/en) + canonical"; el plan §7.1 nombra author/[username]
  y topic/[slug]. Es inconsistente con el post (que sí lo hace bien) — patrón
  conocido pero no aplicado a estas 2 rutas. Gap MASCARADO por tests pobres:
  `topic/.../page.test.tsx:62` solo afirma `canonical` *contiene* `/topic/poetry`
  (matchea con y sin prefijo, y no mira `languages`); el test de author no afirma
  `alternates`. El post no tiene page.test co-localizado.

### 5. about/help/privacy/terms en ambos idiomas — **PASA**
- Las 4 páginas leen de `pages.<page>` vía `getTranslations({locale, namespace})`.
- Paridad de forma es↔en correcta en las 4 (mismos shapes de listas/objetos) y
  contenido realmente traducido (no copy-paste inglés): p.ej. "ACERCA DE GUSBLOG" vs
  "ABOUT GUSBLOG", "POLÍTICA DE PRIVACIDAD" vs "PRIVACY POLICY", etc.

### 6. ./init.sh --full verde; cero hex fuera de globals.css; sin strings sin traducir — **PARCIAL**
- Gate VERDE (arriba) y cero hex: OK. Pero los criterios 3 y 4 incumplen "fechas/
  números por locale" y "hreflang por ruta" → el conjunto del acceptance NO se cumple.

---

## Verificaciones extra solicitadas (confirmadas)

- **Área 6 (leftovers):** REALMENTE traducidos en es/en — not-found-content,
  6× loading.tsx ((home)/authors/topics/dashboard/library/search), profile-skeleton,
  topic-skeleton, theme-toggle (`a11y.toggleTheme`), library-tabs, [locale]/error.tsx
  y global-error.tsx (todos con `t()`). Confirmado.
- **Migración E2E a español:** confirmada; sin asserts de UI inglesa. Sin regresión de
  navegación — TODAS verdes en la corrida del reviewer:
  - f28 foco al `<h1>`: `a11y-seo.spec.ts:21` ✓ (+ skip-link `:5`).
  - f51 tabs same-pathname sin salto: `home.spec.ts:65` ✓ (desktop + mobile).
  - f54 reset de scroll cross-route: `view-transitions.spec.ts:42` ✓.
  - f29 ancla same-page sin TimeoutError: `view-transitions.spec.ts:69` ✓ (desktop + mobile).
- **Paridad de claves:** 507/507, idénticas (confirmado por script propio).

## Fidelidad visual (write editor)

**APROBADA.** Esta feature solo TRADUCE strings sobre un layout ya construido.
- `git diff` de `write-editor.tsx`: cambios son swaps texto→`t()`; `className`/
  estructura BYTE-idénticos (p.ej. `w-[720px] max-w-full`, `flex flex-1 flex-col`
  intactos). Sin cambios de layout/tokens.
- Screenshots reales (build de prod, sesión autenticada del seed) — el reviewer miró
  los píxeles, no la palabra del implementer:
  - `/es/write` desktop 1440: render limpio (barra Panel/Guardar borrador/Publicar,
    tabs Escribir/Vista previa, título "Dale un título a tu historia", dropzone
    "Añade una imagen de portada: arrástrala y suéltala o explora", sidebar Ajustes de
    la historia / ETIQUETAS / VISIBILIDAD Pública·No listada / FECHA DE PUBLICACIÓN).
    **HSCROLL=false** (scrollW==clientW==1440).
  - `/en/write` desktop 1440: render limpio; ICU "0 words / ~1 min read". HSCROLL=false.
  - `/es/write` mobile 390: el prompt largo del dropzone envuelve dentro de la card,
    sin desbordar. **HSCROLL=false**.
  Los strings españoles (más largos) NO rompen ni desbordan el layout en desktop ni
  mobile. Composición fiel a Mkyd0/P9L6xs.
- about/help/privacy/terms: sin frame Pencil → fidelidad = consistencia con /about +
  tokens; cero hex. OK.

---

## Cambios requeridos (bloquean el cierre)

1. **`src/components/ui/stat-card.tsx:25`** — reemplazar
   `value.toLocaleString('en-US')` por un formateo locale-aware (p.ej. recibir el
   string ya formateado vía `useFormatter().number(value)` / `getFormatter()` en la
   page, o pasar el `locale` y usar `value.toLocaleString(locale)`), para que el
   Writer Dashboard muestre el separador de miles correcto en es ("12.418") y en
   ("12,418"). Actualizar `stat-card.test.tsx:15` (hoy lockea `'12,418'`) para afirmar
   el formato por locale, de modo que el gate detecte regresiones.

2. **`src/app/[locale]/(main)/author/[username]/page.tsx:28,33`** — usar el path
   lógico y emitir hreflang + canonical localizado, igual que `post/[slug]`
   (`getPathname({locale, href})` para canonical y `alternates.languages` es/en sobre
   `routing.locales`). Reutilizar el helper `localizedAlternates(locale, '/author/'+username)`
   por consistencia. El canonical debe quedar `/es/author/...`, no `/author/...`.

3. **`src/app/[locale]/(main)/topic/[slug]/page.tsx:29,34`** — idéntico al anterior
   para `/topic/<slug>`: canonical localizado + `alternates.languages` es/en
   (vía `localizedAlternates(locale, '/topic/'+slug)`). Hoy faltan los hreflang y el
   canonical es locale-less.

4. **(Tests que enmascaran el gap, recomendado)** — endurecer
   `topic/[slug]/page.test.tsx` (afirmar `alternates.languages.es/.en` y que el
   canonical incluye el prefijo de locale) y añadir el assert equivalente al test de
   `author/[username]`, para que estos defectos no vuelvan a pasar el gate verdes.

## Cambios opcionales (no bloquean)

- Localizar el `<title>` de metadata de la 404 (`[locale]/(main)/not-found.tsx:15`)
  si Next lo permite en el boundary; el cuerpo ya está traducido.

---

## Re-review (post-fix)

Re-revisión ACOTADA tras el REJECTED previo. NO se re-deriva toda la rúbrica
(ya validada arriba). Se confirman EN VIVO los 2 deltas, se corre el gate
completo de punta a punta y se busca regresión. Gate corrido por el reviewer
sobre DB reseteada (`pnpm db:reset` verde, seed limpio). hreflang/canonical
verificados con `curl + grep` contra el build de producción (`pnpm start`,
:3100, Supabase arriba).

**Veredicto final:** **APPROVED**

### DEFECTO 1 — Números locale-aware — **RESUELTO**

- `src/components/ui/stat-card.tsx:1,28,33`: eliminado `value.toLocaleString('en-US')`.
  Ahora `const format = useFormatter()` (next-intl) + `{format.number(value)}`.
  `grep` confirma CERO `toLocaleString`/`'en-US'` reales en `src/` (los únicos
  hits restantes son comentarios en stat-card/publish-date-picker/write-editor/
  format-date — no código).
- `dashboard/page.tsx:117-130` cablea 3× `StatCard` con `stats.published/claps/
  bookmarks` → el path del formatter está vivo en `/es` (el dashboard es Server
  Component; `useFormatter` resuelve el locale del request).
- Prueba del separador (lo que `format.number` delega a `Intl.NumberFormat` del
  locale activo): `Intl.NumberFormat('es').format(12418)` = **"12.418"** vs
  `'en'` = **"12,418"**. El seed real tiene cifras <1000 (sin separador visible),
  pero el comportamiento por locale queda BLOQUEADO por el unit test.
- `stat-card.test.tsx`: reescrito a `renderWithIntl`. Ya NO lockea el formato
  inglés: render `es` afirma `'12.418'`; render `en` afirma `'12,418'` Y NIEGA
  `'12.418'` (prueba directa de que el separador cambia con el locale). 5/5 verde
  (corrido en aislado por el reviewer).

### DEFECTO 2 — hreflang + canonical localizados — **RESUELTO**

- `author/[username]/page.tsx:6,22,32,33,38` y `topic/[slug]/page.tsx:6,23,33,34,39`:
  `generateMetadata` recibe `locale`, importa `localizedAlternates` y emite
  `alternates: localizedAlternates(locale, '/author|topic/...')` (canonical
  localizado + `languages` es/en) + `openGraph.url` localizado con
  `absoluteUrl(getPathname(...))`. Patrón idéntico a `post/[slug]` y home.
- **Verificación EN VIVO** (curl + grep sobre el `<head>` del build de prod;
  Next emite el atributo como `hrefLang` camelCase):
  - `/es/author/mayalinde` → canonical `.../es/author/mayalinde` + **2 hreflang**
    (`hrefLang="es"` → /es, `hrefLang="en"` → /en).
  - `/es/topic/craft` → canonical `.../es/topic/craft` + **2 hreflang** (es/en).
  - `/en/author/mayalinde` y `/en/topic/craft` → canonical conmuta a prefijo `/en`.
  - Contraste (known-good): `/es` (home) y `/es/post/esquinas` → mismos 2 hreflang
    + canonical localizado. author = topic = home = post (paridad de patrón).
  - Antes del fix: author/topic salían con 0 hreflang y canonical sin prefijo.
- `author/[username]/page.test.tsx` y `topic/[slug]/page.test.tsx`: añadidos los
  asserts que faltaban (antes el author no afirmaba `alternates` y el topic usaba
  el laxo `canonical contiene /topic/poetry`). Ahora ambos AFIRMAN
  `alternates.languages = {es:'/es/...', en:'/en/...'}` y `canonical` con prefijo
  de locale, para `es` y para `en`. 5/5 cada uno. El gap ya no puede pasar el gate.

### Reconciliación de paridad de claves

- **Conteo propio del reviewer (mismo método en ambos lados):**
  - Tratando cada array como UNA hoja: **507 ES / 507 EN**, conjuntos IDÉNTICOS
    (`Only in ES: []`, `Only in EN: []`). Coincide con la revisión previa.
  - Expandiendo elementos de array como hojas (legales: values/topics/sections):
    **548 ES / 548 EN**, también idénticos.
- **La diferencia 507 vs 548 es SOLO el método de conteo**, no claves añadidas:
  548 = 507 + los elementos individuales de los arrays de about/help/privacy/
  terms. El implementer reportó "548 sin claves nuevas" (conteo con arrays
  expandidos); el reviewer previo reportó 507 (arrays como hoja). Ambos describen
  el MISMO `messages`. Lo crítico: **es e en son idénticos en claves por los dos
  métodos** (paridad real, cero asimetría) y NO se añadió ninguna clave en el fix
  (los 2 defectos eran de números y SEO-alternates, que no usan copy).

### Gate (`./init.sh --full`) — corrido por el reviewer, DB reseteada

**EXIT 0 — VERDE de punta a punta:**

| Bloque | Resultado |
|---|---|
| Tokens (cero hex fuera de globals.css) | OK |
| Lint (neostandard) | OK |
| Typecheck (tsc --noEmit) | OK |
| **Unit** | **864 passed / 141 files** (858 previos + 6 nuevos de los fixes) |
| Supabase local | OK |
| Integración | OK |
| Build de producción | OK |
| **E2E (playwright, workers:3)** | **129 passed / 35 skipped / 0 failed** (1.8m, 164 total) |

### No-regresión (spot-check)

- **Cero hex** fuera de globals.css (gate OK + grep propio).
- **Flake `mobile-extended.spec.ts:78`**: NO se reprodujo en esta corrida limpia
  (0 failed en todo el suite). No es bloqueo (pasa en aislado; documentado).
- **Navegación f28/f51/f54/f29**: suite E2E completo verde (incluye los specs de
  esas features); sin regresión introducida por los 2 fixes (que solo tocan
  stat-card + metadata de author/topic, no navegación).
- **Paridad de claves intacta** (507/507 y 548/548 idénticos) — el fix no añadió
  ni movió claves.

### Veredicto

Los 2 defectos que motivaron el REJECTED están REALMENTE resueltos (verificación
en vivo, no de palabra), los tests que los enmascaraban ahora los vigilan, el
gate completo está VERDE y no hay regresión. **APPROVED.**

(El reviewer NO marca `done` ni edita `feature_list.json`: lo decide el leader.)
