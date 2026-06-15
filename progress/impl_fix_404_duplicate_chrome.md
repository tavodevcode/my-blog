# Impl — feature 32 `fix_404_duplicate_chrome`

## Causa raíz

El root layout (`src/app/layout.tsx`) NO monta chrome (solo `<html>/<body>` +
skip-link + TransitionRouterProvider). Por eso el `not-found.tsx` raíz montaba
su propio TopNav/MobileNav/Footer para que las URLs sin match (que solo tienen
el root layout) tuvieran navegación.

Pero cuando se lanza `notFound()` **dentro** del route group `(main)` (perfil de
autor o topic inexistente), Next sube al `not-found.tsx` raíz mientras
`(main)/layout.tsx` **ya** montó TopNav/MobileNav/Footer/TabBar → el chrome se
renderizaba **dos veces** (dos TopNav y dos Footer en desktop; dos MobileNav en
mobile).

## Fix (patrón estándar Next App Router: not-found por segmento)

1. **Extraído** el contenido del 404 a un componente ui puro compartido.
2. El **root** not-found conserva su chrome (cubre URLs sin match) y renderiza el
   contenido.
3. **Nuevo** not-found en `(main)` que renderiza **solo** el contenido; el chrome
   lo aporta `(main)/layout.tsx` una sola vez.

### Reparto root vs (main)

| Boundary | Cubre | Chrome | Contenido |
|---|---|---|---|
| `src/app/not-found.tsx` | URLs sin match (solo root layout) | monta TopNav/MobileNav/Footer (lee sesión); **sin** TabBar (diseño Q2IWC) | `<NotFoundContent />` |
| `src/app/(main)/not-found.tsx` | `notFound()` dentro de `(main)` (author/topic/…) | **ninguno** — lo aporta `(main)/layout` (incluye TabBar en mobile) | `<NotFoundContent />` |

Resultado: dentro de `(main)` → un solo chrome (del layout) + contenido; URL raíz
sin match → chrome del root not-found + contenido. Sin duplicación.

Nota de diseño esperada (no es regresión): un 404 dentro de `(main)` en mobile
ahora muestra el **TabBar** (consistente con el resto de `(main)`); el root
not-found sigue **sin** TabBar (frame Q2IWC). Acordado en la spec de la feature.

## Archivos

### Creados
- `src/components/ui/not-found-content.tsx` — componente ui **puro** con el
  `<main id='main' tabIndex={-1}>` + sparkles + ilustración del erizo + kicker
  ERROR 404 + título + texto + CTAs. Markup/clases/responsive **idénticos** al
  404 anterior (fidelidad iDUxR desktop / Q2IWC mobile intacta). Sin chrome, sin
  sesión, sin el wrapper `<div flex min-h-dvh>`.
- `src/app/(main)/not-found.tsx` — Server Component **síncrono** y puro: envuelve
  `<NotFoundContent />` en `<div className='flex flex-1 flex-col'>` (resuelve el
  `flex-1` del `<main>` dentro del `<div className='flex-1'>` con el que el layout
  envuelve children, para que el cuerpo ocupe el alto — centrado vertical en
  mobile). `export const metadata` con el title del 404. **Sin** nav/footer/sesión.
- `src/components/ui/not-found-content.test.tsx` — unit del componente puro
  (contenido, CTAs, sin navigation/contentinfo, ilustración decorativa).
- `src/app/(main)/not-found.test.tsx` — assert clave: renderiza el contenido y
  **NO** hay `navigation` ni `contentinfo` (si los hubiera, sería el bug de vuelta);
  mantiene `<main id='main' tabIndex={-1}>` para la a11y de la f28.
- `e2e/not-found.spec.ts` — `/author/<inexistente>` responde 404 con **exactamente
  un** nav Main + un contentinfo (desktop) / un MobileNav (mobile); y `/zzz-no-existe`
  (URL raíz) sigue mostrando el 404 con su chrome.

### Tocados
- `src/app/not-found.tsx` — ahora importa y renderiza `<NotFoundContent />` dentro
  de su `<div className='flex min-h-dvh flex-col'>` con TopNav/MobileNav/Footer;
  conserva la lectura de sesión y `export const metadata`. Eliminado el markup
  inline del 404 (movido al componente compartido).
- `src/app/not-found.test.tsx` — comentario de cabecera actualizado al nuevo
  reparto; las assertions (chrome + contenido, sesión muestra Write, ilustración
  decorativa) siguen válidas porque el root sigue montando chrome + contenido.

## Tests

- Unit dirigidos: `not-found-content.test.tsx`, `(main)/not-found.test.tsx`,
  `not-found.test.tsx` → **12 passed**.
- Suite unit completa vía `./init.sh`: **626 passed** (119 files). Antes 619 +7
  nuevos.
- E2E `e2e/not-found.spec.ts --workers=2`: **4 passed** (desktop-1440 y
  mobile-390): un solo nav/footer en `/author/<inexistente>`; URL raíz desconocida
  conserva su chrome.

## Resultado `./init.sh` (modo rápido)

Todo `[OK]`: entorno, package manager (pnpm, sin npm/yarn), archivos del arnés,
feature_list válido (34 features, 1 in_progress), **cero hex fuera de
globals.css**, lint neostandard limpio, typecheck limpio, **626 tests unitarios
verdes**.

E2E ejecutado aparte (Supabase local + `pnpm dev`): `e2e/not-found.spec.ts` 4/4
verde.

## Restricciones respetadas

- Solo pnpm; cero deps nuevas; cero hex fuera de globals.css; TS estricto;
  neostandard (sin semicolons, comillas simples, 2 espacios); 4 capas
  (`NotFoundContent` es componente ui puro, sin import directo de supabase-js).
- `<main id='main' tabIndex={-1}>` y sparkles intactos (a11y f28 / foco tras
  navegación).
- Diseño del 404 sin cambios (markup/clases idénticos).
