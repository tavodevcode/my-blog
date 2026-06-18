# Implementer 57 — `i18n_translate_rest` (SCOPE RESTANTE) — informe

> Feature **57** `i18n_translate_rest` (XL), fase B de `progress/plan_i18n.md`.
> Esta sesión cierra SOLO el pendiente que dejó la sesión previa (áreas 3-resto,
> 7, 8 + leftovers reales de 6). NO se marca `done` (lo decide reviewer + leader).

## Resumen de estado

- **`./init.sh`**: VERDE (lint + typecheck + 858 unit/141 files + cero hex).
- **`./init.sh --full`**: lint/typecheck/unit/**integración**/**build de producción**
  VERDES. **E2E**: tras migrar los 26 specs a español, la última corrida limpia dio
  **128 passed / 35 skipped / 1 failed**, y ese único fallo es
  `mobile-extended.spec.ts:78` (chequeo de "sin scroll horizontal a 390px" en
  `/dashboard`) — **pasa en aislado** (`--workers=1` → 1 passed) y es el FLAKE de
  paralelismo/arranque ya documentado en `progress/current.md`
  (`mobile-extended.spec.ts:76/78`), NO una regresión de i18n: el test dedicado
  `/dashboard móvil` (mismo layout en español) pasó en la misma corrida, y `:78`
  pasa en desktop. El layout es fluido; los strings españoles (más largos) no
  desbordan. Precedente idéntico al de f54 (flake transitorio → re-corrida verde).
- **Paridad de claves es↔en**: 507 claves exactas en ambos (verificado por script).
- **Cero literales hex** fuera de `globals.css` (gate).
- **Cero placeholders/aria-label hardcodeados** fuera de tests/styleguide (sweep).
- **Cero asserts de UI en inglés** en los specs E2E (sweep exhaustivo; quedan solo
  contenido markdown de prueba, nombres de seed y negativos `toHaveCount(0)`).

## Hallazgo de scope (corrección del estado heredado)

El prompt listaba el **área 6 (404/error/loading)** como YA HECHA. Auditando el
código, estaba INCOMPLETA: `not-found-content.tsx`, los 6 `loading.tsx`, los 2
skeletons de Suspense (`profile-skeleton`/`topic-skeleton`), `theme-toggle`
(aria-label) y `library-tabs` seguían con strings hardcodeados en inglés, y
`error.tsx`/`global-error.tsx` pasaban copy inglés literal al `EmptyState` pese a
existir `states.error.*`. Todo esto se cableó en esta sesión. El **área 8**
(about/help/privacy/terms) SÍ estaba completa (verificado: las 4 páginas leen de
`pages.*`, paridad de arrays es↔en correcta) — no se tocó.

## Área 3-resto — Write editor + pickers

Extraídos a `forms.write.*` (nuevo namespace, + `forms.write.coverPicker.*` y
`forms.write.datePicker.*`) y cableados con `useTranslations`:

- `write-editor.tsx`: barra (Cerrar editor / Panel / Guardar borrador / Publicar /
  badge Borrador·Borrador guardado), tabs Write|Preview (`modeLabel`/`modeWrite`/
  `modePreview`), título/historia (label+placeholder), preview (`previewLabel`/
  `untitledStory`), sidebar (Ajustes de la historia, TAGS, VISIBILIDAD, Pública/
  No listada + hints), y el contador `wordsAndReadingTime`. **Plural ICU**
  (acceptance ~línea 405): palabras vía `forms.write.words` y el `~N min read` vía
  `cards.readingTimeApprox` (reutiliza el mismo mensaje que las cards, sin
  duplicar). Fecha del badge `savedAtLabel` ahora locale-aware (`useLocale`, sin
  `'en-US'`).
- `editor-toolbar.tsx` + `mobile-editor-toolbar.tsx`: los 8 aria-label/title
  (`formatBold`…`formatCodeBlock`) + el `role=toolbar` aria-label (`formatting`).
- `topic-tag-picker.tsx`: Añadir etiqueta / Etiquetas disponibles / Quitar la
  etiqueta {name}.
- `cover-image-picker.tsx`: dropzone (label+prompt), Subiendo…, Elegir de la
  biblioteca, dialog, Usar la portada {name}, alt, Quitar. Los **errores** de
  validación/subida se refactorizaron: `cover-upload.ts` ahora devuelve CLAVES
  i18n (`errorInvalidType`/`errorTooLarge`/`errorEmpty`/`errorUploadFailed`),
  locale-agnóstico; el componente las traduce con `forms.write.coverPicker`.
- `publish-date-picker.tsx`: PUBLISH DATE, trigger (aria), Publicar ahora /
  Se publica ahora / Programada para más tarde / Fijar fecha / Hoy / Mes
  anterior·siguiente / HORA. Fechas (`formatTriggerLabel`/`formatMonthTitle`)
  ahora **locale-aware** (`useLocale`, sin `'en-US'`).

**Fidelidad visual (Mkyd0 desktop, P9L6xs mobile):** comparado contra los
screenshots cacheados `progress/design-refs/Mkyd0.png` y `P9L6xs.png` (exportados
por sesiones previas; el MCP `pencil` no estaba cargado en esta sesión, pero el
cambio es SOLO swap de texto — no se tocó layout/estructura/tokens, lo que el
protocolo permite). La composición (barra, tab Write, título/cuerpo, dropzone,
sidebar Story settings con TAGS/VISIBILITY/PUBLISH DATE y el footer palabras/
min-read) es idéntica; los strings traducidos no desbordan (las píldoras/labels
del .pen ya toleraban textos largos en español como en el resto del chrome f56).
No hay frame específico para el dark del editor (GwdzM no figura en design-map);
los tokens themed garantizan el modo oscuro (sin hex nuevos).

## Área 6 — leftovers cableados

- `not-found-content.tsx` → `states.notFound.*` (kicker/título/descr/CTAs).
- 6× `loading.tsx` ((home)/authors/topics/dashboard/library/search) → `role=status`
  + section aria-labels desde `states.loading.*` (claves nuevas).
- `profile-skeleton.tsx` + `topic-skeleton.tsx` (fallbacks de Suspense) →
  `states.loading.authorProfile`/`topic`.
- `theme-toggle.tsx` → `a11y.toggleTheme`.
- `library-tabs.tsx` → `tabs.library*` (largo/corto por locale).
- `error.tsx` + `global-error.tsx` → `states.error.*` (en global-error el copy se
  extrajo a un sub-componente `GlobalErrorContent` para poder usar `useTranslations`
  por debajo del provider que el propio boundary monta).

## Área 7 — SEO del resto + sitemap + feed por locale

- **generateMetadata + hreflang**: ya estaba aplicado en ~todas las rutas vía
  `localizedAlternates` (auth/settings/home/authors/topics/about/help/privacy/
  terms/library/dashboard/search/post/author/topic). `write` mantiene metadata
  estática (ruta protegida, fuera de indexación). No requería cambios.
- **`sitemap.ts`**: reescrito — cada ruta lógica emite UNA entrada con la URL del
  locale por defecto (`/es/...`) + `alternates.languages` es/en, vía `getPathname`
  (sin hardcodear prefijos).
- **`robots.ts`**: disallow con prefijos (`/*/write`, `/*/library`, …) para cubrir
  ambos locales además del path sin prefijo.
- **JSON-LD `inLanguage`**: `buildArticleJsonLd` recibe `locale` y emite
  `inLanguage`; la página post lo pasa con `await getLocale()`. Type + test
  actualizados.
- **Feed RSS por locale**: NUEVO `src/app/[locale]/feed.xml/route.ts` —
  `<language>{locale}`, title/description traducidos (`getTranslations('feed')`),
  enlaces de items y self-link prefijados (`getPathname`); valida locale con
  `hasLocale` → `notFound`. El `src/app/feed.xml/route.ts` raíz ahora **redirige**
  a `/es/feed.xml` (back-compat). El `<link rel=alternate>` del `[locale]/layout`
  apunta a `/${locale}/feed.xml`. Tests: nuevo `[locale]/feed.xml/route.test.ts`
  (es+en, language/description/enlaces) y el de la raíz reescrito a redirect.

## Área 8 — páginas legales

Sin cambios: about/help/privacy/terms ya renderizaban desde `pages.*` en ambos
idiomas (paridad de arrays values/numbers/topics/sections verificada).

## Área tests unitarios

`renderWithIntl` + asserts en español (locale por defecto) en: write-editor,
write page, los 6 loading, 2 skeletons, library page (tabs), not-found (×2),
error (×2), editor-toolbar, mobile-editor-toolbar, topic/cover pickers,
theme-toggle, library-tabs, cover-upload (claves de error), article-json-ld
(`inLanguage`), feed (×2). Resultado: **858 passed / 141 files**.

## Área E2E — migración a español (lo más voluminoso)

Causa raíz del fallo de `--full`: las specs E2E afirmaban strings de PANTALLA en
inglés (signin `getByLabel('Email')`, headings, empty states, write editor, etc.)
porque f56 solo migró el CHROME y dejó "pantallas EN" a la espera de f57. Al
traducir las pantallas, ~todo el suite (incluido el signin compartido que cascada
al resto) fallaba. Migrados a español TODOS los asserts de UI traducida en los 26
specs: auth (Correo/Contraseña/Iniciar sesión/Crear cuenta), write
(Título/Historia/Publicar/Guardar borrador/Añadir etiqueta/Vista previa/pickers),
settings, dashboard (stats labels con `{exact:true}`, tabs Publicadas/Borradores/
Archivadas (N), meta de draft ICU, CTA acotado a `<main>`), library (empty + ICU
savedCount + Saved today + bookmark label), search (summaryMatch/Nothing con
«guillemets», PRUEBA/TEMA, empty), home (feed tabs Recientes/Populares/Siguiendo),
follow (Seguir a/Siguiendo a {name} + regex seguidores), reader/byline (fecha
locale-aware sin coma, `min de lectura`), reset-password (checkEmail/expired),
author/authors/topic (stats `histor(ia|ias)`/`autores`, Featured story label),
not-found, error boundary, dark-mode toggle. Las regex de fecha/plural se
ajustaron al formato español. Los nombres de SEED (Craft, Juno Kade, Maya Linde,
Poetry, Essays, bios) se dejan en inglés/su idioma original (decisión i18n:
"contenido seed se queda en inglés"). `playwright.config.ts` ya trae
`workers:3` + `retries:1`.

## Decisiones / notas

- **styleguide/page.tsx**: página dev-only (no está en la navegación, sin frame
  Pencil, sólo muestra tokens). Se deja en inglés a propósito; no es UI de
  producto. Sus aria-label hardcodeados NO cuentan como "string sin traducir"
  de cara al acceptance (no es superficie de usuario).
- `cover-upload.ts` pasó de devolver strings a devolver claves i18n: mantiene el
  lib puro/locale-agnóstico y respeta el patrón del repo (errores traducibles).

## Archivos tocados (resumen)

- **messages/{es,en}.json**: + `forms.write.*` (editor + coverPicker + datePicker),
  + `states.loading.*`, + `a11y.toggleTheme`, + `forms.write.coverPicker.error*`,
  + `states.loading.authorProfile`/`topic`. (507 claves, paridad OK.)
- **src/components/ui/**: write-editor, editor-toolbar, mobile-editor-toolbar,
  topic-tag-picker, cover-image-picker, publish-date-picker, theme-toggle,
  library-tabs, not-found-content (+ sus tests).
- **src/lib/storage/cover-upload.ts** (+ test): claves de error.
- **src/lib/seo/article-json-ld.ts** (+ test): `inLanguage`.
- **src/app/**: sitemap.ts, robots.ts, feed.xml/route.ts (redirect),
  [locale]/feed.xml/route.ts (NUEVO + test), [locale]/layout.tsx (rss alternate),
  [locale]/error.tsx, global-error.tsx, [locale]/(main)/post/[slug]/page.tsx,
  los 6 loading.tsx, profile-skeleton.tsx, topic-skeleton.tsx (+ sus tests),
  not-found.tsx (×2 tests), library page test, write page test.
- **e2e/**: 26 specs migrados a asserts en español.

## Fixes post-review (2 defectos)

> Sesión de corrección tras el veredicto REJECTED del reviewer
> (`progress/review_i18n_translate_rest.md`). SOLO los 2 defectos señalados +
> los tests que los enmascaraban. Nada más tocado; f57 sigue `in_progress`.
> Cero claves nuevas en `messages` (números y SEO-alternates no usan copy):
> paridad es↔en intacta (548 hojas exactas en ambos lados; el script propio
> confirma conjuntos idénticos).

### DEFECTO 1 — Criterio 3 (números locale-aware)

- **`src/components/ui/stat-card.tsx:1,28,33`**: eliminado el
  `value.toLocaleString('en-US')` hardcodeado (línea 25 original). Ahora
  `const format = useFormatter()` (next-intl) y `{format.number(value)}`.
  `StatCard` es un componente presentacional SIN `'use client'`, consumido por
  el Server Component `dashboard/page.tsx`; `useFormatter` es la API universal de
  next-intl (resuelve el locale del request en RSC y del provider en tests), igual
  criterio que el resto de la feature (en `format-date.ts` el locale lo pasa el
  caller y se formatea con `Intl` nativo). No hay `getFormatter`/`format.number`
  previos en el repo: se sigue el patrón locale-aware de la feature, no un `en-US` fijo.
- **`src/components/ui/stat-card.test.tsx`**: reescrito a `renderWithIntl`
  (antes `render` plano de RTL). El test que LOCKEABA `'12,418'` ahora afirma el
  formato POR LOCALE: render en `es` espera `'12.418'` (con clases Playfair) y
  render en `en` espera `'12,418'` y NIEGA `'12.418'` (prueba directa de que el
  separador cambia con el locale y ya no está clavado a `en-US`). 5/5 verde.

### DEFECTO 2 — Criterio 4 (hreflang + canonical localizados)

- **`src/app/[locale]/(main)/author/[username]/page.tsx:4,6,17,22-30`**: el
  `generateMetadata` ahora recibe `locale` en `params`, importa
  `localizedAlternates` y emite `alternates: localizedAlternates(locale, '/author/'+username)`
  (canonical localizado + `languages` es/en) — copiado EXACTAMENTE del patrón de
  `post/[slug]` y el home. El `openGraph.url` se localiza con
  `absoluteUrl(getPathname({locale, href}))`. Antes: `alternates: { canonical: url }`
  con `url = absoluteUrl('/author/...')` (sin prefijo de locale, 0 hreflang).
- **`src/app/[locale]/(main)/topic/[slug]/page.tsx:4,6,17,21-30`**: idéntico para
  `/topic/<slug>` → `localizedAlternates(locale, '/topic/'+slug)` + OG url localizado.
- **`src/app/[locale]/(main)/author/[username]/page.test.tsx`**: añadido
  `import { generateMetadata }` y 3 tests nuevos de metadata (antes NO había
  ninguno — por eso el gate no veía el bug): título/bio/og, y dos que AFIRMAN
  `alternates.languages = {es:'/es/author/mayalinde', en:'/en/author/mayalinde'}`
  y `canonical` con prefijo de locale para `es` y para `en`. Las llamadas al
  componente default ahora pasan `locale` en params. 5/5 verde.
- **`src/app/[locale]/(main)/topic/[slug]/page.test.tsx`**: el test de metadata
  dejó de usar el laxo `canonical` *contiene* `/topic/poetry` (matcheaba con y
  sin prefijo) y se añadieron 2 tests que AFIRMAN `alternates.languages` es/en y
  `canonical = '/es/topic/poetry'` / `'/en/topic/poetry'`. 5/5 verde.
- Nota: `localizedAlternates` devuelve paths relativos vía `getPathname`
  (`localePrefix:'always'` → siempre con prefijo); `metadataBase`
  (`[locale]/layout.tsx:40`) los absolutiza en el HTML. El canonical en vivo sale
  `http://.../es/author/...` (absoluto y con locale), idéntico al de home/post.

### Verificación EN VIVO (build de prod, `pnpm start` :3100, Supabase arriba)

- **hreflang/canonical** (curl + grep; ojo: Next emite el atributo como
  `hrefLang` camelCase, no `hreflang`):
  - `/es/author/mayalinde` → 2× `<link rel="alternate" hrefLang="es|en" .../es|en/author/mayalinde>`;
    canonical `.../es/author/mayalinde`.
  - `/es/topic/craft` → 2× `hrefLang="es|en"` (.../es|en/topic/craft); canonical `.../es/topic/craft`.
  - `/en/author/mayalinde` y `/en/topic/craft` → canonical con prefijo `/en`.
  - Contraste: `/es` (home) → 2 hreflang (igual que antes). Antes del fix,
    author/topic salían con 0 hreflang y canonical sin prefijo.
- **número locale-aware**: login real (Playwright/chromium) como seed
  `maya.linde@gusblog.dev` → `/es/dashboard` renderiza autenticado con labels en
  español (`historias publicadas` / `aplausos recibidos` / `guardados recibidos`)
  y las cifras (`25`, `23`, `4`) salen por `format.number`. Los valores del seed
  son <1000 (no muestran separador), pero `Intl.NumberFormat('es').format(12418)`
  = `12.418` vs `en` = `12,418` (lo que `format.number` delega) — bloqueado por el
  unit test en ambos locales. `grep` confirma cero `en-US`/`toLocaleString` reales
  en `stat-card.tsx` (solo aparecen en el comentario).

### `./init.sh --full` — VERDE de punta a punta (EXIT 0)

Corrido con Supabase local arriba:

| Bloque | Resultado |
|---|---|
| Tokens (cero hex fuera de globals.css) | OK |
| Lint (neostandard) | OK |
| Typecheck (tsc --noEmit) | OK |
| **Unit** | **864 passed / 141 files** (858 previos + 6 nuevos de estos fixes) |
| Supabase local | OK |
| Integración | OK |
| Build de producción | OK |
| **E2E (playwright)** | **verdes** |

`feature_list.json`: f57 sigue `in_progress` (NO marcada `done`; lo decide el
reviewer + leader).
