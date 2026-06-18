# Plan de integración i18n — next-intl + rutas con prefijo de locale

> Plan de ejecución para implementers. Español por defecto (`/es`) + inglés (`/en`),
> ambos prefijos visibles. NO re-derivar arquitectura: este doc fija las decisiones.
> Basado en `progress/explore_i18n_surface.md` + verificación contra docs oficiales
> de next-intl (next-intl.dev) y Next 16 (nextjs.org) el 2026-06-17.
> Stack: Next **16.2.9** App Router + React **19.2.4** + TS estricto + Tailwind + Supabase, **pnpm**.

---

## 0. Decisiones globales (resumen ejecutivo)

| Tema | Decisión |
|---|---|
| Librería | **next-intl `4.13.0`** (peerDeps: `next ^16.0.0`, `react ^19.0.0` → compatible). Instalar con `pnpm add next-intl`. |
| Estrategia de routing | **Prefijo de locale `always`**: `/es/...` y `/en/...` SIEMPRE visibles, incluido el default. |
| Locales | `locales: ['es','en']`, `defaultLocale: 'es'`. |
| Detección | `localeDetection: false` (el usuario quiere `/es` por defecto explícito; sin auto-redirect por `accept-language` que sorprenda). El **selector** cambia el locale; `/` redirige a `/es`. |
| Middleware/Proxy | Componer el middleware de next-intl con el `updateSession` de Supabase **dentro de `src/proxy.ts`** (Next 16 renombró `middleware.ts`→`proxy.ts`). |
| Navegación | `TransitionLink` y `TransitionRouterProvider` pasan a usar el `Link`/`useRouter`/`usePathname` de `src/i18n/navigation.ts` por debajo (localización automática del prefijo, punto único de control). |
| Mensajes | `messages/es.json` + `messages/en.json` en la **raíz del repo**, namespaced por área. |
| Feed/Sitemap | **Sitemap único** con `alternates.languages` (hreflang es/en) por entrada. **Feed RSS por locale**: `/es/feed.xml` + `/en/feed.xml`, con un `/feed.xml` raíz que redirige a `/es/feed.xml` (back-compat del `<link>` ya emitido). |

---

## 1. Setup next-intl (App Router, Next 16)

### 1.1 Instalar
```bash
pnpm add next-intl
```
(Sin codemod; setup manual abajo. Confirmado `next-intl@4.13.0` declara `peerDependencies.next: "...^16.0.0"` y `react: "...^19.0.0"`.)

### 1.2 `src/i18n/routing.ts` (NUEVO)
```ts
import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  // El usuario quiere /es y /en visibles SIEMPRE (también el default).
  localePrefix: 'always',
  // Sin redirección automática por accept-language/cookie previa: '/' → '/es'
  // de forma determinista; el cambio de idioma es explícito vía el selector.
  localeDetection: false,
})
```
> Nota: `defineRouting` es la fuente única de verdad. `routing.locales` es un
> readonly tuple `('es'|'en')[]`; reutilizarlo en `generateStaticParams` y en
> `hasLocale`.

### 1.3 `src/i18n/navigation.ts` (NUEVO) — APIs locale-aware
```ts
import { createNavigation } from 'next-intl/navigation'
import { routing } from './routing'

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing)
```
> Estos wrappers prefijan el locale automáticamente. `usePathname` aquí
> devuelve el path **SIN** prefijo de locale (clave para el active-state del nav,
> ver §4). `getPathname({locale, href})` se usa server-side para sitemap/hreflang.

### 1.4 `src/i18n/request.ts` (NUEVO) — config por request (RSC)
```ts
import { getRequestConfig } from 'next-intl/server'
import { hasLocale } from 'next-intl'
import { routing } from './routing'

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  }
})
```
> `requestLocale` viene del segmento `[locale]` (lo provee `setRequestLocale` o el
> proxy). El `import(...)` dinámico carga el bundle de mensajes del locale activo.
> La ruta `../../messages/...` asume `src/i18n/request.ts` → raíz/`messages/`.

### 1.5 `next.config.ts` — plugin (EDITAR existente)
Archivo actual: `next.config.ts:71-78` exporta `const nextConfig` y `export default nextConfig`.
Envolver con el plugin (NO tocar la config de `images`, f42/f43):
```ts
import createNextIntlPlugin from 'next-intl/plugin'
// ...todo lo existente de images...

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseRemotePatterns(),
    dangerouslyAllowLocalIP: allowLocalImageIP(),
  },
}

const withNextIntl = createNextIntlPlugin()
export default withNextIntl(nextConfig)
```
> `createNextIntlPlugin()` sin argumentos enlaza por convención `./src/i18n/request.ts`.
> (Si por estructura no lo encuentra, pasar la ruta explícita:
> `createNextIntlPlugin('./src/i18n/request.ts')`.)

### 1.6 `messages/es.json` + `messages/en.json` (NUEVOS, raíz del repo)
Estructura namespaced (ver §5). `es.json` es la fuente canónica (idioma por defecto);
`en.json` debe tener **las mismas claves**. Arrancar con los namespaces de la
sub-feature A (chrome + metadata global) y crecer en B.

---

## 2. Restructura de rutas bajo `src/app/[locale]/…`

### 2.1 Qué se MUEVE a `src/app/[locale]/`
Todo lo que renderiza UI navegable. Mover **dentro de `[locale]/`** conservando los
route groups (los grupos `(...)` no afectan la URL, solo organizan):

```
src/app/[locale]/
  layout.tsx                 ← NUEVO (provider + html lang + setRequestLocale)
  not-found.tsx              ← MOVER desde app/(main)/not-found.tsx (404 con chrome)
  (main)/   (todo el grupo: (home), about, author/[username], authors, dashboard,
            help, library, post/[slug], privacy, search, settings, styleguide,
            terms, topic/[slug], topics, layout.tsx)
  (auth)/   (check-email, new-password, reset-password, signin, signup, layout.tsx)
  (editor)/ (write, layout.tsx)
  feed.xml/route.ts          ← MOVER aquí (feed por locale, ver §7)
```

### 2.2 Qué se QUEDA en la raíz `src/app/` (NO mover — son app-global, sin locale)
- `src/app/layout.tsx` → **se transforma en root layout mínimo** (ver 2.4).
- `src/app/sitemap.ts` → uno solo, emite ambos locales (§7).
- `src/app/robots.ts` → uno solo (ajustar disallow con prefijos, §7).
- `src/app/not-found.tsx` (raíz) → **fallback global** para URLs sin locale válido.
- `src/app/error.tsx` → boundary global (puede quedarse; ver gotcha §11 sobre i18n en error).
- `src/app/auth/recovery/route.ts` → handler de canje PKCE (ver §3, ajustar redirect con locale).
- `src/app/favicon.ico`, `globals.css`, tests a nivel app.
- **`/feed.xml` raíz**: añadir un `src/app/feed.xml/route.ts` mínimo que **redirige** a
  `/es/feed.xml` (back-compat del `<link rel=alternate>` global, §7).

### 2.3 Root layout `src/app/layout.tsx` (EDITAR → mínimo, sin `<html>` propio dentro de [locale])
Problema: hoy `app/layout.tsx:53-66` pinta `<html lang='en'>`, fuentes, `data-theme`,
skip-link y `<TransitionRouterProvider>`. Con `[locale]`, el `<html lang>` debe
derivar del locale → debe vivir en `[locale]/layout.tsx`. Pero Next exige **un solo
`<html>/<body>`**. Decisión:

- **El `<html>/<body>` se mueve a `src/app/[locale]/layout.tsx`** (con `lang={locale}`).
- `src/app/layout.tsx` (root) queda como **passthrough** que solo retorna `children`
  (Next lo permite; el `<html>` lo aporta el layout de `[locale]`). Mantener aquí
  SOLO lo verdaderamente global que no dependa de locale si hiciera falta; en la
  práctica: `export default function RootLayout({children}) { return children }`.
  - Las **fuentes** (`next/font` Playfair/Inter/Geist, `app/layout.tsx:9-22`) y el
    `export const metadata` global (`:24-39`) se **mueven a `[locale]/layout.tsx`**
    para poder aplicar `<html className={...font vars}>` y metadata localizada.
  - El **skip-link `Saltar al contenido`** (`:61`) pasa a `[locale]/layout.tsx` y se
    traduce (`t('a11y.skipToContent')`).

> Alternativa rechazada: dejar `<html>` en root y solo setear `lang` vía script —
> rompe SSR sin flash y es frágil. El patrón oficial de next-intl pone `<html>` en
> `[locale]/layout.tsx`.

### 2.4 `src/app/[locale]/layout.tsx` (NUEVO)
```tsx
import type { Metadata } from 'next'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { TransitionRouterProvider } from '@/components/providers/transition-router-provider'
import { routing } from '@/i18n/routing'
import { normalizeTheme, THEME_COOKIE } from '@/lib/theme/theme'
import './globals.css'   // mover el import de globals aquí

// ...definiciones de playfairDisplay / inter / geist (idénticas a las actuales)...

export function generateStaticParams () {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.global' })
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t('siteName'), template: `%s — ${t('siteName')}` },
    description: t('siteDescription'),
    alternates: {
      // hreflang del documento + canonical localizado (ver §7).
      languages: { es: '/es', en: '/en' },
      types: { 'application/rss+xml': `/${locale}/feed.xml` },
    },
  }
}

export default async function LocaleLayout (
  { children, params }: { children: React.ReactNode, params: Promise<{ locale: string }> }
) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  // Habilita rendering ESTÁTICO de este árbol (sin esto, usar getTranslations/
  // useTranslations fuerza dynamic). Imprescindible con localePrefix:'always'.
  setRequestLocale(locale)

  const cookieStore = await cookies()
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value)
  const skip = await getTranslations({ locale, namespace: 'a11y' })

  return (
    <html
      lang={locale}
      data-theme={theme ?? undefined}
      className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}
    >
      <body>
        <a href='#main' className='skip-link'>{skip('skipToContent')}</a>
        <NextIntlClientProvider>
          <TransitionRouterProvider>{children}</TransitionRouterProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
```
> `NextIntlClientProvider` sin props lee locale+messages del contexto del request
> (provistos por `request.ts`). Esto entrega los mensajes a los Client Components.

### 2.5 `not-found` y `error` por locale
- **`src/app/[locale]/not-found.tsx`**: mover el actual `app/(main)/not-found.tsx`
  aquí. Renderiza `not-found-content.tsx` ya traducido. Captura los `notFound()`
  lanzados DENTRO de `[locale]` (incluido el `hasLocale` del layout).
- **`src/app/not-found.tsx`** (raíz): se queda como fallback para paths que ni
  siquiera entran en `[locale]` (no deberían tras el proxy, pero es la red de
  seguridad). Texto: español por defecto (no hay locale en contexto → fijar `es`).
- **`error.tsx`**: el boundary raíz (`app/error.tsx`) es Client Component (`'use client'`).
  GOTCHA: un error en el render del layout de `[locale]` puede ocurrir **antes** de
  que el provider monte → no asumir `useTranslations` disponible. Decisión: mantener
  `app/error.tsx` con copy bilingüe mínimo leído de un mapa local por locale
  detectado del pathname (`/en/...` → en, resto → es), SIN depender del provider.
  Opcionalmente añadir `src/app/[locale]/error.tsx` para errores dentro del árbol
  localizado (ahí sí hay provider). Sub-feature B.

### 2.6 Redirección `/` → `/es`
La provee el **proxy de next-intl** automáticamente (con `localePrefix:'always'`,
cualquier path sin prefijo se redirige al `defaultLocale`). No hace falta un
`redirect()` manual en una page raíz. Verificar que NO quede una `app/page.tsx` raíz
huérfana (hoy la home vive en `(main)/(home)/page.tsx`, que se mueve a `[locale]`).

---

## 3. Composición de middleware → `src/proxy.ts` (CRÍTICO)

### 3.1 Contexto y rename Next 16
- Hoy: `src/middleware.ts` (función `middleware`) llama `updateSession(request)` de
  `src/lib/supabase/middleware.ts`. Matcher en `src/middleware.ts:12-14`.
- **Next 16 deprecó `middleware.ts` → `proxy.ts`** (función `middleware`→`proxy`).
  Decisión: **renombrar a `src/proxy.ts`** (codemod opcional:
  `pnpm dlx @next/codemod@canary middleware-to-proxy .`) y componer ahí.
  `src/middleware.ts` aún funciona (deprecado), pero estandarizamos en `proxy.ts`.

### 3.2 Problema de composición
- next-intl trae su propio middleware (`createMiddleware(routing)`) que **redirige**
  (`/`→`/es`) y **reescribe** internamente, devolviendo su propia `NextResponse`.
- Supabase `updateSession` **escribe cookies de sesión** en su `NextResponse` y
  **redirige** rutas protegidas a `/signin` (ahora con prefijo de locale).
- Ambos pueden querer redirigir y ambos tocan cookies → hay que encadenarlos con un
  orden claro y **propagar cookies entre respuestas**.

### 3.3 Orden recomendado y approach concreto
**i18n primero, auth después, fusionando cookies en la respuesta final.** Razón: el
prefijo de locale es estructural (define el path canónico); auth razona sobre el path
**ya prefijado** (`/es/dashboard`). Si el path no trae locale, next-intl redirige y
cortamos ahí (no tiene sentido correr auth sobre una URL que va a cambiar).

`src/proxy.ts` (NUEVO, reemplaza `src/middleware.ts`):
```ts
import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'

import { routing } from '@/i18n/routing'
import { updateSession } from '@/lib/supabase/middleware'

const handleI18nRouting = createMiddleware(routing)

export async function proxy (request: NextRequest) {
  // 1) next-intl: resuelve locale, redirige '/'→'/es', normaliza el prefijo.
  const intlResponse = handleI18nRouting(request)

  // Si next-intl decidió redirigir o reescribir, respetarlo y NO correr auth
  // sobre una URL que va a cambiar (evita doble-redirect y cookies perdidas).
  // Un redirect trae header 'location'; un rewrite trae 'x-middleware-rewrite'.
  const isRedirect = intlResponse.headers.has('location')
  const isRewrite = intlResponse.headers.has('x-middleware-rewrite')
  if (isRedirect) return intlResponse

  // 2) Supabase: refresca sesión + protege rutas (con el path ya prefijado).
  //    updateSession DEBE recibir el request para leer/escribir cookies de sesión.
  const authResponse = await updateSession(request)

  // Si auth redirige (p. ej. sin sesión en /es/dashboard → /es/signin), gana auth,
  // pero hay que conservar las cookies de locale que next-intl pudo setear.
  if (authResponse.headers.has('location')) {
    intlResponse.cookies.getAll().forEach((c) => authResponse.cookies.set(c))
    return authResponse
  }

  // 3) Sin redirects: fusionar cookies de sesión (authResponse) sobre la
  //    respuesta de next-intl (que en rewrite lleva los headers de routing).
  const merged = isRewrite ? intlResponse : authResponse
  authResponse.cookies.getAll().forEach((c) => merged.cookies.set(c))
  return merged
}

export const config = {
  // Igual filosofía que el matcher actual (src/middleware.ts:12-14) PERO sin
  // excluir sitemap/robots/feed por nombre — next-intl recomienda excluir solo
  // assets y rutas con punto. Excluir además los handlers a nivel app.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
```

### 3.4 Ajustes obligatorios en `updateSession` y rutas de auth (CRÍTICO)
`src/lib/supabase/middleware.ts` razona con **paths sin prefijo** hoy:
- `PROTECTED_PREFIXES = ['/write','/library','/dashboard','/settings']` (`:9`)
- `AUTH_ROUTES = ['/signin','/signup']` (`:12`)
- `isProtectedPath` compara `pathname === prefix || startsWith(prefix+'/')` (`:14-18`)
- `redirectKeepingCookies(..., '/signin')` y `'...'/'` (`:69`, `:73`)

Con `localePrefix:'always'`, el `pathname` llegará como `/es/dashboard`, `/en/signin`,
etc. → **toda esta lógica deja de matchear**. Decisión (implementer debe hacer una
de estas, recomendado A):

- **A (recomendado): normalizar el locale dentro de `updateSession`.** Quitar el
  prefijo antes de comparar y volver a prefijar en los `redirect`:
  ```ts
  import { routing } from '@/i18n/routing'

  function stripLocale (pathname: string): { locale: string, rest: string } {
    const seg = pathname.split('/')[1]
    if (routing.locales.includes(seg as typeof routing.locales[number])) {
      return { locale: seg, rest: pathname.slice(seg.length + 1) || '/' }
    }
    return { locale: routing.defaultLocale, rest: pathname }
  }
  // ...
  const { locale, rest } = stripLocale(pathname)
  if (user === null && isProtectedPath(rest)) {
    return redirectKeepingCookies(request, supabaseResponse, `/${locale}/signin`)
  }
  if (user !== null && AUTH_ROUTES.some((r) => rest === r)) {
    return redirectKeepingCookies(request, supabaseResponse, `/${locale}/`)
  }
  ```
  `redirectKeepingCookies` ya conserva las cookies de sesión (`:32-35`) — bien.

- B (rechazada): añadir variantes con prefijo a las constantes (`['/es/write','/en/write',...]`)
  → duplica y no escala con más locales.

### 3.5 Server Actions y el proxy (GOTCHA de seguridad, doc Next 16)
Next 16: *"Server Functions son POST a la ruta donde se usan; un matcher que excluye
una ruta también salta el Server Function. Verifica auth DENTRO de cada Server
Action, no confíes solo en el proxy."* Las actions de `src/lib/actions/*.ts` ya crean
su propio `createClient()` server-side y validan sesión donde aplica → mantener ese
patrón; el proxy es defensa adicional, no la única. No introducir dependencia del
prefijo de locale en la lógica de las actions (resuelven locale vía `getLocale()`, §5).

### 3.6 Ajuste en `src/app/auth/recovery/route.ts`
`route.ts:21` hace `NextResponse.redirect(new URL('/new-password', request.url))`.
Debe redirigir con locale: derivar el locale del `request` (del referer/cookie o,
más simple, leer el primer segmento si la URL del handler lo trae) y redirigir a
`/${locale}/new-password`. Si el handler queda a nivel app (sin `[locale]`),
defaultear a `/es/new-password` salvo que el flujo conserve el locale. Decisión:
**mover el flujo de recovery dentro de `[locale]`** o pasar `?locale=` al construir el
link del correo; el implementer elige según dónde se origine el `?code=`. Documentar.

---

## 4. Navegación locale-aware + TransitionLink (CRÍTICO)

### 4.1 Estado actual (un único cuello de botella)
- `src/components/ui/transition-link.tsx`: ÚNICO componente que importa `next/link`
  (verificado: `grep` solo lo encuentra ahí). 24 archivos importan `TransitionLink`.
- `src/components/providers/transition-router-provider.tsx`: usa
  `useRouter`/`usePathname` de **`next/navigation`** (`:3`) para `router.push/replace`
  + reset de scroll (f54) + foco (f28) dentro de `startViewTransition`.
- `top-nav.tsx:4` y (probablemente) `nav-link.tsx` usan `usePathname` de
  `next/navigation` para el **active-state** del nav.

### 4.2 Approach recomendado: enchufar next-intl POR DEBAJO (más limpio)
Que `TransitionLink` y el provider sigan exponiendo la MISMA API a los 24 call-sites,
pero usen los wrappers de `src/i18n/navigation.ts` por dentro. Así **ningún href de
los 24 importadores cambia** (siguen pasando `/dashboard`, `/post/x`); el prefijo lo
añade next-intl.

**`transition-link.tsx`** (EDITAR):
- Cambiar `import Link from 'next/link'` → `import { Link } from '@/i18n/navigation'`.
- El `<Link>` de next-intl acepta las mismas props (`href`, `replace`, `scroll`,
  `target`, `onClick`, ...) y **prefija el locale automáticamente**.
- El `handleClick` sigue interceptando para la VT, pero el `router.navigate(url, ...)`
  debe recibir un href **sin** prefijar (el provider usará el `useRouter` de next-intl,
  que prefija). `hrefToString` ya extrae el `pathname` tal cual lo pasó el call-site
  (sin prefijo) → correcto, no tocar la extracción.
- `isExternal`/`isHashOnly` se mantienen.

**`transition-router-provider.tsx`** (EDITAR):
- Cambiar `import { usePathname, useRouter } from 'next/navigation'`
  → `import { usePathname, useRouter } from '@/i18n/navigation'`.
- Consecuencia importante: el `usePathname` de next-intl devuelve el path **SIN**
  prefijo de locale. La comparación same-page `targetPathname === pathname`
  (`:299-301`) usa `resolveTargetPathname(href)` que calcula `new URL(href, location).pathname`
  → ese SÍ trae el prefijo real del navegador (`/es/...`). **Inconsistencia**: comparar
  un pathname sin-prefijo (de next-intl) con uno con-prefijo (de la URL real) rompe la
  detección de navegación same-page (tabs f51, anclas). **Fix concreto:** comparar de
  forma homogénea — usar `window.location.pathname` (con prefijo) en AMBOS lados, o
  des-prefijar ambos. Recomendado: en el provider, derivar el pathname "real con
  prefijo" desde `window.location.pathname` para la lógica de same-page/scroll, y usar
  el `usePathname` de next-intl SOLO si se necesita el path lógico. El efecto que cierra
  la VT depende de que `pathname` (la dep del `useEffect`, `:268`) **cambie** al navegar:
  el `usePathname` de next-intl cambia igual entre rutas distintas (p.ej. `/`→`/about`),
  así que el cierre de la VT sigue disparándose. **Verificar en E2E** (§9) que:
  (a) VT entre rutas distintas cierra y enfoca el `<h1>`; (b) cambio de locale
  (mismo path lógico, distinto prefijo) **sí** dispara el efecto (el `pathname` de
  next-intl NO cambia, pero la URL sí → ver 4.4, tratarlo como navegación que
  resetea scroll); (c) tabs same-page f51 siguen sin abrir VT.
- `router.push/replace` del `useRouter` de next-intl aceptan `{ scroll }` y una opción
  `{ locale }`. La firma de `navigate(href, {replace, scroll})` no cambia para los
  call-sites; internamente el push prefija el locale actual.

> Por qué este approach y no "prefijar a mano en TransitionLink": centralizar en
> next-intl evita re-implementar la lógica de prefijo/normalización (default locale,
> rutas externas, basePath) y mantiene un único punto de verdad. El `TransitionLink`
> sigue siendo el chokepoint de VT; next-intl es el chokepoint de locale.

### 4.3 Active-state del nav (`top-nav.tsx`, `nav-link.tsx`)
Cambiar `usePathname` de `next/navigation` → `usePathname` de `@/i18n/navigation`
en estos componentes. Así el `pathname` que comparan contra `NAV_ITEMS` (`/`, `/topics`,
...) viene **sin** prefijo y los items (que se definen sin prefijo) matchean sin tocar
las constantes. Si se dejara `next/navigation`, el pathname traería `/es/...` y ningún
item marcaría activo.

### 4.4 Selector de idioma (cambiar locale conservando el path)
Componente nuevo `src/components/ui/language-switcher.tsx` (`'use client'`):
```tsx
'use client'
import { useLocale } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

export function LanguageSwitcher () {
  const locale = useLocale()
  const pathname = usePathname()   // path SIN prefijo (p.ej. '/post/x')
  const router = useRouter()

  function switchTo (next: typeof routing.locales[number]) {
    if (next === locale) return
    // Mismo path lógico, otro locale: next-intl reescribe el prefijo.
    router.replace(pathname, { locale: next })
  }
  // ...UI con tokens (ver §8)...
}
```
> `router.replace(pathname, {locale})` es el patrón oficial. NO pasa por la VT del
> `TransitionRouterProvider` (usa el router de next-intl directamente) → el cambio de
> idioma es una navegación "dura" del prefijo. Aceptable (no es navegación entre
> pantallas). Si se quisiera VT también aquí, habría que extender `navigate` para
> aceptar `{locale}` y pasarlo a `router.replace`; **no recomendado en sub-feature A**
> (añade complejidad al provider ya delicado de f28/f54). Documentar como mejora futura.

---

## 5. Strings/mensajes — estrategia

### 5.1 Namespacing (por área, refleja la topología del repo)
Claves en `messages/{es,en}.json`:
```
metadata.global          (siteName, siteDescription)
metadata.<route>         (about.title, post.title con placeholders, ...)
a11y                     (skipToContent, navMain, footer, account, ...)
nav                      (stories, topics, authors, about, search, signIn, getStarted, write, ...)
mobileNav                (openMenu, sections, ...)
footer                   (help, privacy, terms, rss, copyright con {year})
userMenu                 (dashboard, library, settings, signOut)
cards                    (readingTime, ...)   ← ver §6 (ICU plural)
reader                   (share, save, follow, following, more, ...)
forms.auth               (emailLabel, passwordLabel, placeholders, forgot, submit, ...)
forms.settings / forms.write / forms.newsletter
errors.auth / errors.posts / errors.settings / errors.engagement / errors.follow
                         ← mensajes de Server Actions (§5.4)
states                   (notFound.*, error.*, empty.search, empty.library, ...)
pages.about / pages.privacy / pages.terms / pages.help   (prosa larga por bloques)
```
> Regla: `es.json` es canónico; `en.json` debe tener las mismas claves (un test de
> paridad de claves ayuda, §9). Strings con interpolación usan sintaxis ICU:
> `"copyright": "© {year} gusblog"`, plurales con `{count, plural, ...}` (§6).

### 5.2 Server Components → `getTranslations`
```ts
import { getTranslations } from 'next-intl/server'
const t = await getTranslations('nav')        // locale del request (setRequestLocale)
t('stories')
```
Usar en pages/layouts RSC y en `generateMetadata` (`getTranslations({locale, namespace})`).

### 5.3 Client Components → `useTranslations`
```tsx
'use client'
import { useTranslations } from 'next-intl'
const t = useTranslations('forms.auth')
t('submit')
```
Requiere `NextIntlClientProvider` montado (ya en `[locale]/layout.tsx`). Aplica a
`signin-form`, `write-editor`, `theme-toggle`, `language-switcher`, nav, etc.

### 5.4 Server Actions → `getTranslations` + `getLocale`
`src/lib/actions/*.ts` son `'use server'`. Reemplazar los `return { error: '...' }`
literales por claves traducidas:
```ts
import { getTranslations } from 'next-intl/server'

export async function signIn (_prev, formData) {
  const t = await getTranslations('errors.auth')   // locale del request actual
  // ...
  if (email === '' || password === '') return { error: t('missingCredentials') }
  if (error !== null) return { error: t('badCredentials') }
  // ...
}
```
> `getTranslations` en una action resuelve el locale del request entrante (la action
> es un POST a la ruta `/es/...` o `/en/...`, así que el locale viaja). Si se necesita
> el string del locale explícito, `getLocale()` lo devuelve. GOTCHA documentado por
> next-intl: *"considera el caso en que el usuario cambia de locale mientras el
> mensaje está visible"* — como los errores se renderizan inline tras el POST, el
> locale del POST es el correcto; no persistir el string, re-resolver en cada submit.
> Migrar los ~44 mensajes (auth 15, posts 13, settings 11, engagement-core 9,
> posts-core 4, follow 4, engagement 4, follow-core 2) → namespaces `errors.*`.
> Los `throw new Error(...)` internos (no mostrados al usuario) pueden quedarse en
> inglés (logs), pero los `return { error }` visibles SÍ se traducen.

---

## 6. Fechas/números/plurales

### 6.1 Fechas → locale-aware (eliminar `'en-US'` hardcodeado)
`src/lib/format-date.ts` fija `'en-US'` en 3 formatters (`:7`, `:13`, `:22`).
Decisión: **parametrizar por locale**. Dos vías:
- **Vía next-intl (recomendada para RSC/Client con provider):** usar `useFormatter()`
  (client) / `getFormatter()` (server) → `format.dateTime(date, {month:'short', day:'numeric'})`.
  next-intl toma el locale del contexto. Ideal en componentes (`post-card`,
  `post-article`, author profile).
- **Vía util pura parametrizada (para call-sites sin contexto):** cambiar la firma a
  `formatPostDate(isoDate, { locale, withYear })` y construir `Intl.DateTimeFormat(locale, ...)`
  on-the-fly (o cachear por locale). Mantiene `timeZone:'UTC'`.

**Call-sites a tocar** (todos pasan a recibir/usar el locale activo):
- `src/lib/format-date.ts` (los 3 formatters + `formatMonthYear`, `formatPostDate`).
- `src/components/ui/publish-date-picker.tsx:71,80` (`toLocaleDateString('en-US')`).
- `src/components/ui/write-editor.tsx:79` (`toLocaleTimeString('en-US')`).
- `src/components/ui/stat-card.tsx:25` (`toLocaleString('en-US')` → números).
- `src/lib/saved-date.ts` (`formatEditedLabel`, "edited yesterday"/relativas → mover a
  ICU/`format.relativeTime` o mensajes por locale).
> Recomendación: en componentes usar `useFormatter`/`getFormatter` (cero `'en-US'`);
> en utils compartidas dejar el `locale` como parámetro explícito y que el caller lo
> pase (desde `useLocale()`/`getLocale()`).

### 6.2 Plurales → ICU (sustituir el helper casero)
`src/lib/story-meta.ts:12-14` `pluralize` (concatena `'s'`) es **inservible en español**.
`src/lib/reading-time.ts:19-21` `readingTimeLabel` → `"N min read"` sin plural real;
además `write-editor.tsx:405` repite `~N min read` inline (string duplicado).

Decisión: mover a mensajes ICU plural y resolverlos con `useTranslations`/`getTranslations`:
```json
// es.json
"cards": {
  "readingTime": "{count, plural, one {# min de lectura} other {# min de lectura}}",
  "claps": "{count, plural, one {# aplauso} other {# aplausos}}",
  "bookmarks": "{count, plural, one {# guardado} other {# guardados}}",
  "words": "{count, plural, one {# palabra} other {# palabras}}"
}
```
```json
// en.json
"cards": {
  "readingTime": "{count, plural, one {# min read} other {# min read}}",
  "claps": "{count, plural, one {# clap} other {# claps}}",
  "bookmarks": "{count, plural, one {# bookmark} other {# bookmarks}}",
  "words": "{count, plural, one {# word} other {# words}}"
}
```
- `readingTimeLabel(content)` → deja de devolver el string; los componentes llaman
  `t('cards.readingTime', { count: readingTimeMinutes(content) })`. `reading-time.ts`
  conserva solo `wordCount`/`readingTimeMinutes` (cálculo puro), sin el literal.
- `writerStoryMeta` (server-side helper): convertir a que reciba un `t` (o resolver con
  `getTranslations('cards')`) y arme la meta con las claves ICU. Eliminar `pluralize`.
- Unificar `write-editor.tsx:405` para que use la misma clave `cards.readingTime`.

---

## 7. SEO / metadata

### 7.1 `generateMetadata` localizado por ruta
Las ~22 rutas con `generateMetadata`/`metadata` (lista en `progress/explore...`)
pasan a `generateMetadata` async que recibe `{ params: Promise<{locale}> }` y usa
`getTranslations({ locale, namespace: 'metadata.<route>' })`. Añadir en cada una:
```ts
alternates: {
  canonical: `/${locale}${path}`,            // canónico localizado
  languages: {                                // hreflang es/en de ESTA ruta
    es: `/es${path}`,
    en: `/en${path}`,
  },
},
```
Para rutas dinámicas (`post/[slug]`, `author/[username]`, `topic/[slug]`) construir
`path` con el slug. El `metadataBase` global (en `[locale]/layout.tsx`) hace que estos
paths relativos se absoluticen.

### 7.2 `site.ts` localizado
`SITE_NAME`/`SITE_DESCRIPTION` (`src/lib/site.ts:9-12`) hoy son constantes inglesas.
Decisión: mantener `SITE_NAME = 'gusblog'` (marca, no se traduce) pero
`SITE_DESCRIPTION` pasa a `metadata.global.siteDescription` en los mensajes
(consumido vía `getTranslations`). `SITE_URL`/`absoluteUrl()` se quedan (no dependen
de locale; el locale lo añade el path que se les pasa).

### 7.3 `sitemap.ts` — único, con alternates por locale
`src/app/sitemap.ts` (se queda en raíz). Para cada URL emitir **una entrada por
locale** con `alternates.languages` usando `getPathname({locale, href})`:
```ts
import { getPathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

function localized (href: string) {
  return {
    url: absoluteUrl(getPathname({ locale: routing.defaultLocale, href })),
    alternates: {
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, absoluteUrl(getPathname({ locale: l, href }))])
      ),
    },
  }
}
```
Aplicar a `staticRoutes`, `postRoutes`, `authorRoutes`, `topicRoutes` (mantener
`priority`/`changeFrequency`/`lastModified` actuales). Decisión: emitir como URL
principal la del `defaultLocale` (`/es/...`) + alternates es/en. (Si se prefiere
emitir N filas, también vale; una fila con alternates es lo idiomático.)

### 7.4 `robots.ts` — disallow con prefijos
`src/app/robots.ts:14` lista `['/write','/library','/dashboard','/settings']`. Con
prefijos deben cubrir ambos locales: `['/*/write','/*/library','/*/dashboard','/*/settings']`
(o enumerar `/es/...` y `/en/...`). El `sitemap` sigue apuntando a `/sitemap.xml`.

### 7.5 Feed RSS — **por locale** + redirect del raíz
- **Mover** `feed.xml/route.ts` a `src/app/[locale]/feed.xml/route.ts`. El handler
  recibe el `locale` del segmento; resolver `getTranslations({locale, namespace:'feed'})`
  para `<title>`/`<description>` y poner `<language>{locale}</language>` (hoy fijo `en`,
  `route.ts:55`). Las URLs de los `<item>` se prefijan: `getPathname({locale, href:'/post/'+slug})`.
- **`/feed.xml` raíz** (NUEVO, `src/app/feed.xml/route.ts`): `GET` que hace
  `redirect('/es/feed.xml')` (back-compat: el `<link rel="alternate">` global apuntaba
  a `/feed.xml`; ahora el de `[locale]/layout` apunta a `/${locale}/feed.xml`, ver 2.4).
- Razón de feed-por-locale (vs uno solo): el contenido editorial (títulos/excerpts) y
  el `<language>` difieren; un lector que sigue `/en/feed.xml` espera metadatos en
  inglés. Coste bajo (el handler ya existe; solo se parametriza).

### 7.6 JSON-LD `inLanguage`
`src/components/seo/json-ld.tsx` + `src/lib/seo/article-json-ld.ts`: parametrizar
`inLanguage` con el locale activo (`getLocale()` o prop). Sub-feature B.

---

## 8. Selector de idioma — ubicación y estilo

- **Dónde:** junto al `ThemeToggle`. En `top-nav.tsx` (desktop, cerca del toggle/
  UserMenu) y en `mobile-nav.tsx` (dentro del panel de menú, junto al toggle).
- **Comportamiento:** §4.4 — `router.replace(pathname, {locale})` (next-intl),
  conserva el path lógico. Dos opciones es/en; marcar el activo (`aria-current` o
  `aria-pressed`). Accesible por teclado.
- **Diseño:** **NO hay frame Pencil** para este control (es una extensión fuera del
  diseño, exactamente como el `UserMenu` y el propio `ThemeToggle` que ya viven fuera
  del `.pen`). Construirlo con **tokens existentes** (mismas clases que `theme-toggle.tsx`:
  `bg-surface-secondary`, `border-border-subtle`, `text-text-muted`,
  `text-accent-primary`, `rounded-full`, sombras `--shadow-toggle-knob`). Coherencia
  visual con el toggle (pareja de controles en la barra). Forma sugerida: segmented
  control "ES | EN" tipo píldora, o un botón con menú. El implementer puede pedir
  variables al MCP `pencil` (`get_variables`) para confirmar tokens, pero **no** crear
  frame nuevo.

---

## 9. Impacto en tests / E2E

### 9.1 Qué rompe
- **Todas las rutas E2E pasan a `/es/...`** (o `/en/...`). Los `page.goto('/dashboard')`,
  `goto('/signin')`, etc. deben apuntar a `/es/dashboard`. Auditar `e2e/` completo.
- Los **redirects de auth** ahora son `/es/signin`, `/es/` → ajustar asserts de URL.
- **RTL que afirman strings en inglés** (p.ej. `getByText('Sign in')`, `'Stories'`,
  `'min read'`, mensajes de error de actions) — fallan porque el default es español.
  Decisión: re-escribir los asserts contra los strings **del locale del test** (por
  defecto `es`) o, mejor, contra claves traducidas mediante el helper (abajo).
- Componentes que usan `useTranslations`/`useFormatter`/`useLocale` **lanzan sin
  provider** → todo render RTL de esos componentes necesita envolverlos.

### 9.2 Helper de render propuesto (RTL)
`src/test/render-intl.tsx` (o util en el setup de tests):
```tsx
import { NextIntlClientProvider } from 'next-intl'
import { render } from '@testing-library/react'
import esMessages from '../../messages/es.json'

export function renderWithIntl (
  ui: React.ReactElement,
  { locale = 'es', messages = esMessages } = {}
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>
  )
}
```
- Reemplazar `render(...)` por `renderWithIntl(...)` en los tests de componentes que
  consumen i18n. Para tests que también dependen de `TransitionRouterProvider`,
  componer ambos providers (el provider de VT ya tolera estar fuera de router via el
  contexto null, pero next-intl no — siempre envolver con `NextIntlClientProvider`).
- Para Server Components / `generateMetadata`: testear vía E2E o mockear
  `getTranslations`. next-intl expone utilidades de testing; alternativamente afirmar
  contra el JSON de mensajes importado.
- **Test de paridad de claves** (nuevo, barato): assert que `Object.keys` profundas de
  `es.json` === las de `en.json` (evita claves faltantes que rompen en runtime).

### 9.3 E2E de la integración delicada (obligatorios)
- `/` redirige a `/es` (proxy).
- Navegación entre rutas (`/es` → `/es/about`) con **VT**: cierra y enfoca `<h1>` (f28).
- **Reset de scroll** cross-pathname sigue funcionando (f54).
- **Cambio de locale** con el selector: `/es/post/x` → `/en/post/x`, mismo contenido,
  strings en inglés, sin perder scroll de forma rota.
- **Auth con prefijo**: sin sesión, `/es/dashboard` → `/es/signin`; con sesión,
  `/es/signin` → `/es/`.
- Tabs same-page f51 **no** abren VT (no regresión).

---

## 10. División en sub-features (orden + criterio de "verde")

> Recomendado partir en **3** (A1/A2 + B) para acotar riesgo del middleware/navegación,
> que es lo más delicado. Cada paso debe quedar **verde** (build + lint + tests + E2E
> del paso) antes del siguiente.

### Sub-feature A1 — Fundación i18n + routing + middleware + provider (SIN traducir copy aún)
**Scope:** instalar next-intl; crear `i18n/{routing,navigation,request}.ts`; plugin en
`next.config.ts`; crear `[locale]/layout.tsx` (provider + html lang + setRequestLocale
+ generateStaticParams); **mover** los 3 grupos + páginas + not-found bajo `[locale]`;
root layout passthrough; componer `src/proxy.ts` (i18n + Supabase) y ajustar
`updateSession`/`auth/recovery` con prefijo; enchufar `TransitionLink` + provider +
nav active-state a `@/i18n/navigation`; `messages/{es,en}.json` con SOLO los namespaces
necesarios para que compile (pueden empezar casi vacíos, p.ej. `a11y.skipToContent`).
**Sizing:** L (toca routing, proxy, navegación — el corazón). Es el paso de mayor riesgo.
**Verde cuando:** `pnpm build` ok; `/` → `/es`; todas las pantallas cargan bajo `/es` y
`/en`; auth redirige con prefijo; VT/scroll/foco (f28/f54) y tabs (f51) sin regresión
(E2E §9.3); E2E existentes actualizados a `/es/...`.

### Sub-feature A2 — Traducir CHROME + metadata global + selector de idioma
**Scope:** externalizar a mensajes los strings de `top-nav`, `mobile-nav`, `footer`,
`user-menu`, `tab-bar`, skip-link; `metadata.global` (siteName/description) +
`generateMetadata` del `[locale]/layout`; construir `LanguageSwitcher` y colocarlo en
TopNav + MobileNav; unificar el idioma mezclado (chrome inglés + skip-link español).
**Sizing:** M. **Verde cuando:** el chrome se muestra en es/en según prefijo; el
selector cambia locale conservando path; RTL del chrome usan `renderWithIntl` y pasan;
test de paridad de claves verde.

### Sub-feature B — Traducir el resto + fechas/plurales + SEO por ruta + feed/sitemap/hreflang + páginas legales
**Scope:** cards/lector (`post-card`, `featured-story-card`, `story-row`, `post-article`,
share/more/clap/bookmark/follow); formularios `(auth)`/`settings`/`write`/`newsletter`
incl. **mensajes de error de Server Actions** (`errors.*`); empty states / `not-found-content`
/ `error.tsx` / loadings; **fechas/números** locale-aware (`format-date`, los ~5
call-sites `'en-US'`, `saved-date`, `stat-card`) vía `useFormatter`/`getFormatter`;
**plurales ICU** (`story-meta`, `reading-time`, `write-editor:405`); `generateMetadata`
localizado por ruta + `alternates.languages`/canonical; `site.ts` description;
`sitemap.ts` con alternates; `robots.ts` con prefijos; **feed por locale** + redirect
raíz; JSON-LD `inLanguage`; páginas `about`/`privacy`/`terms`/`help` en ambos idiomas
(prosa larga por bloques).
**Sizing:** XL (es el grueso del volumen: ~200+ strings + prosa). Puede subdividirse si
hace falta (B1 cards+lector+forms+errores; B2 fechas/plurales/empty/404/error;
B3 SEO/metadata/feed/sitemap/hreflang/JSON-LD; B4 páginas legales/about). 
**Verde cuando:** cero strings ingleses en `/es`; fechas/plurales correctos en español
("4 jun", "3 aplausos"); hreflang/canonical presentes; `/es/feed.xml` y `/en/feed.xml`
válidos; sitemap con alternates; páginas legales en ambos idiomas; suites RTL/E2E verdes.

---

## 11. Riesgos / gotchas (checklist para implementers)

1. **`setRequestLocale` obligatorio** en `[locale]/layout.tsx` (y en pages que rendericen
   estático y usen `getTranslations`/`useTranslations`). Sin él, el árbol se vuelve
   dynamic y `generateStaticParams` no rinde estático. Llamarlo **antes** de cualquier
   `getTranslations`.
2. **`generateStaticParams`** debe devolver `routing.locales.map(locale => ({locale}))`
   en `[locale]/layout.tsx` (o las pages estáticas no se prerenderizan por locale).
3. **`not-found()` dentro de `[locale]`**: el `hasLocale(...) ? : notFound()` del layout
   captura locales inválidos; el `not-found.tsx` debe vivir **dentro de `[locale]`** para
   renderizar con chrome+i18n. El `not-found.tsx` raíz es solo red de seguridad (default
   `es`, sin provider).
4. **View Transitions × next-intl** (§4.2): el provider ahora usa el `usePathname` de
   next-intl (sin prefijo). Cuidar la comparación same-page (mezclar pathname con/sin
   prefijo rompe la detección) y verificar que (a) la VT entre rutas cierra/enfoca,
   (b) el cambio de **locale** (mismo path lógico) no deja la VT colgada — por eso el
   selector usa `router.replace` directo de next-intl, fuera de la VT.
5. **Cookies en el proxy compuesto** (§3.3): si auth redirige, **copiar** las cookies de
   `intlResponse` a `authResponse` antes de devolver (y viceversa en el caso normal),
   o se pierde el `Set-Cookie` de locale o el de sesión. Probar el refresh de sesión
   (token caducado) bajo prefijo.
6. **URLs de auth/redirect con locale** (§3.4): `updateSession` razona hoy con paths
   sin prefijo → des-prefijar antes de comparar y re-prefijar en los `redirect`
   (`/${locale}/signin`, `/${locale}/`). `auth/recovery/route.ts` también.
7. **Server Actions + matcher** (§3.5): las actions son POST a su ruta; el matcher que
   excluye una ruta salta también la action. Mantener la verificación de sesión DENTRO
   de cada action (ya lo hacen) — no delegar solo en el proxy.
8. **Rename `middleware.ts`→`proxy.ts`** (Next 16): hacer el rename (o codemod) y
   actualizar cualquier referencia/doc. La función debe llamarse `proxy`.
9. **Feed/sitemap** (§7): mover feed dentro de `[locale]`, dejar redirect en `/feed.xml`;
   el `<link rel=alternate>` del layout debe apuntar a `/${locale}/feed.xml`. Sitemap con
   `getPathname` para no hardcodear prefijos.
10. **`messages/*.json` fuera de `src`**: el `import('../../messages/...')` en
    `request.ts` asume raíz. Si se ubican en `src/messages`, ajustar la ruta relativa.
11. **Paridad de claves es/en**: una clave presente solo en un locale rompe en runtime
    al cambiar de idioma. Añadir el test de paridad (§9.2) desde A2.
12. **`localeDetection:false`**: evita auto-redirect por `accept-language`; el default
    explícito es `/es`. Si en el futuro se quiere "recordar" el idioma elegido, next-intl
    lo gestiona vía su cookie `NEXT_LOCALE` cuando `localeDetection` no está deshabilitado
    — decisión consciente de mantenerlo OFF por ahora (determinismo del default español).
13. **`globals.css` import**: hoy se importa en `app/layout.tsx`; al mover el `<html>`
    a `[locale]/layout.tsx`, mover ahí el `import './globals.css'`.
