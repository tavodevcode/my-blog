# Explore: superficie i18n de gusblog

> Mapa de terreno para añadir i18n (soporte español, **español por defecto**).
> Read-only. Nada se editó. Evidencia con `path:línea`.
> Fecha: 2026-06-17.

## TL;DR

- **NO existe infraestructura i18n.** Cero librerías, cero `messages/`/`locales/`, cero `i18n` en `next.config.ts`.
- **Next `16.2.9`**, React `19.2.4` (App Router, RSC). Gestor: **pnpm** (`packageManager: pnpm@11.1.1`).
- **Todos los strings están HARDCODEADOS inline** en JSX y en constantes de módulo. No hay capa de mensajes ni claves. Incluso hay strings ya en español sueltos (el skip-link), o sea idioma mezclado.
- Magnitud: **~76 componentes + 21 rutas `page.tsx`**; **~160 strings de atributo/texto visible** + **~44 mensajes de error** en Server Actions = **~200+ strings distintos** (orden de magnitud: **bajas centenas**).
- Fechas/números: **`Intl.DateTimeFormat`/`toLocale*` hardcodeados a `'en-US'`** en varias utils y componentes. Pluralización: **helper ad-hoc solo-inglés** (`+'s'`), que **no sirve para español**.

---

## 1. ¿Existe ya algún i18n? → NO (cero infraestructura)

Búsqueda en `package.json`, `pnpm-lock.yaml` y `src/`:

- **Librerías i18n:** ninguna. `grep -iE "next-intl|i18next|react-i18next|react-intl|@formatjs|lingui"` sobre `package.json` y `pnpm-lock.yaml` → **0 resultados**.
- **Uso de API i18n** (`useTranslations`, `getTranslations`, `formatMessage`, `FormattedMessage`, `t(`) en `src/` → **0 resultados**.
- **Directorios** `messages/`, `locales/`, `i18n/`, `lang/` → **no existen** (búsqueda `find` excluyendo node_modules/.next).
- **Clave `i18n` en `next.config.ts`** → **no existe** (`next.config.ts` solo configura `images`; las únicas coincidencias de "locale" son comentarios en español). Ver `next.config.ts:71-76`.

### Versiones (de `package.json`)
- `next`: **`16.2.9`** (`package.json:21`)
- `react` / `react-dom`: **`19.2.4`** (`package.json:22-23`)
- `eslint-config-next`: `16.2.9`
- Gestor de paquetes: **pnpm** `packageManager: "pnpm@11.1.1"` (`package.json:48`); scripts `dev/build/start` con `next` (`package.json:6-8`).

**Conclusión:** greenfield total para i18n. Hay que elegir e instalar la estrategia desde cero. Para Next 16 App Router/RSC, `next-intl` es el candidato natural (server + client components); alternativa ligera: diccionarios propios + helper `getDictionary(locale)` sin dependencia.

---

## 2. `<html lang>` y layout raíz

Archivo: **`src/app/layout.tsx`** (RSC, async).

- **`lang` se fija en `<html lang='en'>` → `src/app/layout.tsx:54`. Valor actual hardcodeado: `en`.** (En i18n con español por defecto, esto debe pasar a `es` o derivarse del locale activo.)
- También fija `data-theme` (cookie de tema) en `<html>` (`layout.tsx:53-57`) — precedente del patrón "leer cookie en el layout y pintar atributo en `<html>`", **reutilizable para un esquema i18n por cookie** (ver §3).
- **Metadata global SÍ existe** en el mismo archivo (`layout.tsx:24-39`):
  - `title.default = SITE_NAME`, `title.template = "%s — gusblog"`, `description = SITE_DESCRIPTION` (los tres salen de `@/lib/site`, ver §4 metadata).
  - `metadataBase`, y `alternates.types['application/rss+xml'] = '/feed.xml'`.
- **String en español ya hardcodeado** en el body: el skip-link `Saltar al contenido` (`layout.tsx:61`). Confirma que el copy va inline y que el idioma hoy está **mezclado** (chrome en inglés, skip-link en español).

---

## 3. Estructura de rutas (coste prefijo-de-locale vs cookie)

### Route groups bajo `src/app/`
- `(auth)` → `check-email`, `new-password`, `reset-password`, `signin`, `signup` (+ `layout.tsx`)
- `(editor)` → `write` (+ `layout.tsx`)
- `(main)` → `(home)` (índice), `about`, `author/[username]`, `authors`, `dashboard`, `help`, `library`, `post/[slug]`, `privacy`, `search`, `settings`, `styleguide`, `terms`, `topic/[slug]`, `topics` (+ `layout.tsx`)
- Fuera de grupos: `auth/recovery`, `feed.xml/` (route handler), `robots.ts`, `sitemap.ts`, raíz `layout.tsx`, `not-found.tsx`, `error.tsx`.

### Conteo de rutas
- **`page.tsx`: 21 en total** (`find src/app -name page.tsx | wc -l`).
- `layout.tsx`: **4** (raíz + uno por grupo `(auth)`/`(editor)`/`(main)`).
- Especiales: `not-found.tsx` ×2 (raíz + `(main)`), `error.tsx` ×1 (raíz), `loading.tsx` ×7.
- Route handlers no-página: `feed.xml/route.ts`, `robots.ts`, `sitemap.ts`.

### Navegación: rutas absolutas + wrapper propio
- **Sí, navegación con rutas absolutas** tipo `/`, `/topics`, `/authors`, `/about`, `/search`, `/signin`, `/signup`, `/write`, `/dashboard`, `/library`, `/settings`, `/post/[slug]`, `/topic/[slug]`, `/author/[username]`, `/help`, `/privacy`, `/terms`, `/reset-password`, `/feed.xml`.
  - Ejemplos: `top-nav.tsx:45-50` (`NAV_ITEMS`), `mobile-nav.tsx:28-33` (`MENU_ITEMS`), `footer.tsx:13-17` (`NAV_LINKS`), `user-menu.tsx:78-101`.
- **Wrapper de navegación propio: `TransitionLink`** (`src/components/ui/transition-link.tsx`) — drop-in de `next/link` que envuelve la navegación soft en una View Transition vía `TransitionRouterProvider` (`src/components/providers/transition-router-provider.tsx`). Usado en ~25 archivos. **Punto único de control de navegación** muy conveniente para i18n: si se elige prefijo de locale, el prefijado de hrefs podría centralizarse aquí (y en `router.navigate`).

### Coste relativo: prefijo `/es`,`/en` vs cookie
- **Cookie (sin prefijo) → COSTE BAJO.** Ya existe el patrón "leer cookie en el layout raíz y pintar atributo en `<html>`" para el tema (`layout.tsx:49-55`); replicarlo para `locale` es directo. **Cero cambios en las ~21 rutas ni en los hrefs absolutos** (todo el árbol de URLs se queda igual). Contras: no hay URL distinta por idioma (peor para SEO/compartir, y el sitemap no puede ofrecer `hreflang` por URL).
- **Prefijo de locale (`/es`, `/en`) → COSTE ALTO.** Requeriría (a) reestructurar el árbol bajo un segmento `[locale]` (mover los 3 grupos + 21 páginas), (b) middleware de detección/redirección de locale (hoy `src/lib/supabase/middleware.ts` ya existe y habría que componerlo), (c) **prefijar TODOS los hrefs absolutos** o centralizar el prefijado en `TransitionLink` + `router.navigate`, (d) ajustar `sitemap.ts`/`robots.ts`/canónicos por locale. A favor: URL por idioma, `hreflang`, mejor SEO.
- **Recomendación de dimensionamiento:** dado que el requisito es "**español por defecto**" (un idioma dominante, quizá inglés secundario), la **vía cookie** minimiza el blast-radius; el prefijo solo se justifica si SEO multi-idioma es objetivo explícito. La existencia de `TransitionLink` como cuello de botella único hace que, si más adelante se quiere prefijo, el coste de hrefs sea acotable.

---

## 4. Inventario de strings de UI (lo más importante)

**Veredicto: 100% hardcodeado inline.** No hay centralización, ni archivo de copy, ni claves. Los textos viven como:
- nodos de texto JSX (`>Stories<`, `>Sign in<`, …),
- constantes de módulo (`NAV_ITEMS`, `VALUES`, `NUMBERS`, `PAGE_INTRO`, …),
- y valores de atributos `aria-label`, `placeholder`, `alt`, `title`.

### Conteos (sobre `src/`, excluyendo `*.test.*`)
- `aria-label=`: **103**
- `placeholder=`: **14**
- `alt=`: **30** (muchos son `alt=''` decorativos → no traducibles)
- `title=`: **13**
- Nodos de texto JSX capitalizados (`>[A-Z]…<`, heurística, sub/sobre-cuenta): **~58**
- **Mensajes de error/validación en Server Actions** (`src/lib/actions/*.ts`): **~44** (12 `throw`/`Error(...)` + ~32 `return { error: '...' }`).

→ **Total traducible ≈ 200+ strings distintos. Orden de magnitud: bajas centenas.**

### Archivos con texto visible: por capa
(número de archivos no-test con `aria-label`/`placeholder`/nodo capitalizado)
| Carpeta | Nº archivos con texto |
|---|---|
| `src/app` | **24** |
| `src/components/ui` | **40** |
| `src/components/layout` | **5** |
| `src/lib/actions` | 0 atributos UI, **pero 8/9 archivos con mensajes de error** (ver abajo) |

### Hotspots (aria-label + placeholder combinados, top)
1. `src/components/ui/write-editor.tsx` — 9
2. `src/components/ui/publish-date-picker.tsx` — 6
3. `src/components/ui/cover-image-picker.tsx` — 5
4. `src/components/layout/mobile-nav.tsx` — 5
5. `src/app/(main)/search/page.tsx` — 5
6. `src/components/ui/signup-form.tsx` — 4
7. `src/app/(main)/styleguide/page.tsx` — 4 (showcase interno; baja prioridad de traducción)
8. `src/app/(main)/(home)/page.tsx` — 4
9. `story-row-menu.tsx`, `signin-form.tsx`, `search-field.tsx`, `new-password-form.tsx`, `tab-bar.tsx`, `dashboard/page.tsx`, `about/page.tsx` — 3 c/u

### Por ÁREA (con archivos principales y evidencia)

**Chrome / layout** (`src/components/layout/`)
- `top-nav.tsx`: `NAV_ITEMS` `Stories/Topics/Authors/About` (`:45-50`), `Search stories…` (`:89`), `Sign in`/`Get started`/`Write` (`:127-133`), `aria-label='Main'` (`:102`), `aria-label='Account menu for …'`.
- `mobile-nav.tsx`: `MENU_ITEMS` (`:28-33`), `Open menu`/`Sections`/`Sign in`/`Get started`/`Search stories` (`:88-161`).
- `footer.tsx`: `NAV_LINKS` `Help/Privacy/Terms` (`:13-17`), `RSS` (`:40`), `© 2026 gusblog` (`:45`), `aria-label='Footer'`.
- `user-menu.tsx`: `Dashboard`/`Your Library`/`Settings`/`Sign out` (`:84-108`), `aria-label='Account menu for ${name}'` (`:51`), `aria-label='Account'`.
- `tab-bar.tsx`: labels de tabs móviles (3 aria-labels).

**Tarjetas / lector**
- `post-card.tsx` (`readingTimeLabel`, fecha; meta `"Jun 4 · 6 min read"`), `featured-story-card.tsx`, `story-list-card.tsx`, `story-row.tsx`.
- `post-article.tsx`: byline, `readingTimeLabel` (`:77`), share/more.
- `share-button.tsx`, `article-more-menu.tsx`, `clap-button.tsx`, `bookmark-button.tsx`, `follow-button.tsx`: labels de acciones (Follow/Following, Share, Save, etc.) — en su mayoría `aria-label`.

**Formularios** (`src/components/ui/` + rutas `(auth)` / `settings` / `write`)
- `signin-form.tsx`: `aria-label='Sign in'`, labels `Email`/`Password`, placeholders `you@example.com`/`Your password`, `Forgot your password?`, botón `Sign in` (`:23-55`).
- `signup-form.tsx`, `reset-password-form.tsx`, `new-password-form.tsx`, `resend-email-form.tsx`, `recovery-link-expired.tsx`: labels/placeholders/botones/errores.
- `account-settings-form.tsx`, `profile-settings-form.tsx`, `settings-text-field.tsx`, `settings-password-field.tsx`, `avatar-picker.tsx`, `cover-image-picker.tsx`.
- `write-editor.tsx` (hotspot): placeholders del editor, `~N min read` (`:405`), toolbar (`editor-toolbar.tsx`, `mobile-editor-toolbar.tsx`), `publish-date-picker.tsx`, `topic-tag-picker.tsx`, `newsletter-form.tsx`.

**Estados** (empty / 404 / error / loading)
- `empty-state.tsx`: componente PURO, copy llega por props (`title`/`description`) → **los textos están en los call-sites** (search/library/dashboard/feed). `:11-20`.
- `search-empty-state.tsx`, `library-hint.tsx`.
- `not-found-content.tsx`: `ERROR 404`, `This page wandered off`, `It was here a moment ago…`, `Back home`/`Search stories`/`Search` (`:57-77`). Compartido por `app/not-found.tsx` y `app/(main)/not-found.tsx`.
- `error.tsx` (boundary raíz): `Something went sideways`, descripción larga, `Try again`/`Back home` (`:34-39`).
- `loading.tsx` ×7: skeletons; texto traducible mínimo (aria-labels de carga si los hay).

**Páginas con copy largo** (texto editorial completo inline)
- `about/page.tsx` (**177 líneas**): `PAGE_INTRO` (`:14-15`), `VALUES` (3 cards título+desc, `:23-42`), `NUMBERS` (`:44-48`), headings `A quiet corner of the internet`, `Our quiet terms`, `Pull up a chair`, CTAs `Start writing`/`Read stories`, kicker `ABOUT GUSBLOG`, varios `aria-label` de sección (`:132-160`).
- `privacy/page.tsx` (**99 líneas**), `terms/page.tsx` (**99 líneas**), `help/page.tsx` (**88 líneas**): copy legal/ayuda íntegro hardcodeado. **Bloques de prosa largos** → el mayor volumen de palabras (aunque pocos "strings" si se traducen por bloque).

**Metadata / SEO**
- `src/lib/site.ts`: `SITE_NAME = 'gusblog'` y `SITE_DESCRIPTION = 'A quiet corner of the internet where writers share essays, field notes and small wonders.'` (constantes hardcodeadas inglés). `SITE_URL`, `absoluteUrl()`.
- `generateMetadata`/`metadata` por ruta: en **~todas** las páginas (`grep` lista ~17 rutas con `generateMetadata`/`export const metadata`), p. ej. `about/page.tsx:50-55` (`title: 'About — gusblog'`, `description: PAGE_INTRO`). Títulos/descripciones hardcodeados inglés.
- `sitemap.ts`, `robots.ts`, `feed.xml/route.ts`: el feed RSS lleva `title`/`description` (vía `site.ts`); habría que decidir locale del feed.
- `src/components/seo/json-ld.tsx` + `src/lib/seo/article-json-ld.ts`: JSON-LD (campos como `inLanguage` podrían parametrizarse por locale).

**Server Actions — mensajes de error (NO olvidar)** `src/lib/actions/*.ts`
- **Inglés hardcodeado, devueltos como `{ error: '...' }`** y mostrados inline en los forms (`role='alert'`). Ejemplos en `auth.ts`:
  - `auth.ts:29` `'Both email and password are required.'`
  - `auth.ts:37` `"That email and password don't match our records. Check them and try again."`
  - `auth.ts:59` `'Your password needs at least 8 characters.'`
  - `auth.ts:73` `'That email already has an account — try signing in instead.'`
  - `auth.ts:144` `'Your reset link expired or was already used…'`
- Conteo por archivo: `auth.ts` 15, `posts.ts` 13, `settings.ts` 11, `engagement-core.ts` 9, `posts-core.ts` 4, `follow.ts` 4, `engagement.ts` 4, `follow-core.ts` 2. **8/9 archivos** con strings.
- **Nota arquitectónica:** son strings de **servidor**; con un esquema i18n hay que pasarles el locale activo (cookie o request) para resolver el mensaje, o devolver claves de error y traducir en el cliente.

---

## 5. Formato de fechas/números y pluralización

### Fechas → `Intl` / `toLocale*`, **hardcodeado a `'en-US'`**
- **Util compartida `src/lib/format-date.ts`** (sin dependencias, usa `Intl.DateTimeFormat`):
  - `POST_DATE_FORMAT` `'en-US'` `{month:'short',day:'numeric'}` → "Jun 4" (`:7-11`)
  - `POST_DATE_WITH_YEAR_FORMAT` `'en-US'` → "Jun 8, 2026" (`:13-18`)
  - `MONTH_YEAR_FORMAT` `'en-US'` `{month:'long',year:'numeric'}` → "March 2024" para "Joined …" (`:22-26`)
  - `formatMonthYear()`, `formatPostDate({withYear})` (`:28-43`). Todas con `timeZone: 'UTC'`.
- Otros usos directos de locale fijo:
  - `publish-date-picker.tsx:71` `toLocaleDateString('en-US', …)` y `:80` (mes+año del calendario).
  - `write-editor.tsx:79` `toLocaleTimeString('en-US', …)` (hora de guardado).
  - `stat-card.tsx:25` `value.toLocaleString('en-US')` (números de stats).
  - `src/lib/saved-date.ts` (`formatEditedLabel`, etiquetas "edited yesterday"/relativas) — revisar para español.
- **Para español:** `'es'`/`'es-ES'` da "4 jun", "8 jun 2026", "marzo de 2024", separadores de millares distintos. Centralizar el locale (parametrizar estas utils) es el cambio clave; el grueso ya pasa por `format-date.ts`, pero hay **4-5 call-sites con `'en-US'` inline** que romperían en español si no se tocan.

### Pluralización → **helper ad-hoc, solo inglés (no apto para ES)**
- `src/lib/story-meta.ts:12-14`:
  ```ts
  function pluralize (count, singular) {
    return `${count} ${count === 1 ? singular : `${singular}s`}`
  }
  ```
  Concatena `'s'` para el plural (`"12 claps"`, `"3 bookmarks"`, `"412 words"`). **Inservible en español** (claps→"aplausos", word→"palabra/palabras", bookmark→"guardado/guardados"; reglas y raíces distintas).
- **Tiempo de lectura** `src/lib/reading-time.ts`:
  - `WORDS_PER_MINUTE = 220` (`:6`), `readingTimeLabel()` → `"${n} min read"` (`:19-21`). **Sin pluralización real** (siempre "min read"); en español "min de lectura"/"min". El número 1 vs N no se distingue.
  - Usado en `post-card.tsx`, `featured-story-card.tsx`, `post-article.tsx`, y `write-editor.tsx:405` (`~N min read` con el literal repetido inline, no vía la util → string duplicado a traducir).

→ **i18n debe sustituir el `pluralize` casero por reglas de plural del locale (p. ej. `Intl.PluralRules` o el sistema de mensajes elegido) y mover `"min read"` a la capa de mensajes.**

---

## Implicaciones para dimensionar el esfuerzo

1. **Elegir estrategia** (recomendado para Next 16 RSC: `next-intl`, o diccionarios propios `getDictionary(locale)`), **instalar con pnpm**.
2. **Locale por cookie** (no prefijo) si el objetivo es "español por defecto" con blast-radius mínimo: replica el patrón de tema en `layout.tsx` y deja las 21 rutas/hrefs intactas. Cambiar `<html lang>` (`layout.tsx:54`) a derivado del locale.
3. **Externalizar ~200+ strings** desde JSX/constantes hacia mensajes. Hotspots: `write-editor.tsx`, formularios `(auth)`/`settings`, `top-nav`/`mobile-nav`/`footer`/`user-menu`, páginas largas `about/privacy/terms/help`, estados `not-found-content`/`error.tsx`/empty states.
4. **Mensajes de error de Server Actions** (~44, 8 archivos): resolver por locale en servidor o devolver claves.
5. **Fechas/números:** parametrizar `format-date.ts` por locale y corregir los ~5 call-sites con `'en-US'` inline.
6. **Pluralización:** reemplazar el `pluralize` solo-inglés (`story-meta.ts`) y el `"min read"` (`reading-time.ts`) por reglas de plural del locale.
7. **Metadata/SEO:** localizar `site.ts` (NAME/DESCRIPTION), `generateMetadata` por ruta, feed/sitemap/robots, `inLanguage` en JSON-LD.
8. **Nota de coherencia:** hoy el idioma está MEZCLADO (chrome inglés + skip-link español en `layout.tsx:61`) — la migración también unifica esto.
