# Implementación — Feature 3: top_nav_footer_layout

> Implementer, 2026-06-11. Fuente de verdad del diseño:
> `progress/explore_top_nav_footer_layout.md` + `progress/design-refs/wcsxw.png`
> (Top Nav 2x) y `lrZTn.png` (Footer 2x). Sin acceso al MCP pencil en esta
> sesión (exploración hecha por el leader).

## Archivos creados

- `src/components/layout/top-nav.tsx` — TopNav fiel a `wcsxw`: padding 20/64
  (`px-16 py-5`), space-between, logo (Crayon Circle `dsK0V` con path exacto
  del .pen + lucide `Feather` 16px blanco + "gusblog" Playfair 24/700), 4
  `NavLink` (reutilizados de la f2) con activo por pathname, Search Pill
  `h7Y7mK` (170×38, crayon outline `XOMwU` viewBox 320×44, "Search stories…"
  Geist 13 muted, enlaza a `/search`) y Nav Wavy Rule `gtefR` (SVG absoluto
  al borde inferior, viewBox 1440×3, stroke border-subtle 1.2,
  `preserveAspectRatio="none"`). Client component (`usePathname`).
- `src/components/layout/top-nav.test.tsx` — 14 tests RTL (mock de
  `next/navigation` vía `vi.hoisted`): landmark nav, logo, 4 links con rutas,
  activo por pathname (6 casos parametrizados incl. `/topic/*` y
  `/author/*`), sin activo en `/post/*`, override `currentPath`, search pill,
  ambos estados de sesión, wavy rule.
- `src/components/layout/footer.tsx` — Footer fiel a `lrZTn`: rule 1px
  `bg-border-subtle` + UNA fila space-between (círculo 20px accent-primary +
  "gusblog" Playfair 18/700 | nav "Footer" con Help/Privacy/Terms/RSS Geist
  13 muted, `href='#'` placeholder | "© 2026 gusblog" Geist 13 muted).
  Padding `px-30 pb-12` (= 0/120/48/120 del .pen), gap 24. Server component.
- `src/components/layout/footer.test.tsx` — 4 tests RTL (contentinfo, logo,
  links por rol con nombre accesible, copyright).
- `src/app/(main)/layout.tsx` — compone `TopNav` (estado sin usuario, default
  de la f3) + `children` (en `flex-1`) + `Footer`, en columna `min-h-dvh`.
- `src/app/(main)/layout.test.tsx` — 2 tests (composición nav/children/
  contentinfo; default sin sesión: Sign in/Get started, sin Write).
- `src/app/(auth)/layout.tsx` — grupo sin nav ni footer (las 5 pantallas auth
  del diseño no los llevan; las rutas llegan en f8/f9).
- `src/app/(auth)/layout.test.tsx` — 1 test (children sin navigation ni
  contentinfo).

## Archivos movidos (git mv, imports intactos)

- `src/app/page.tsx` → `src/app/(main)/page.tsx` (contenido sin tocar)
- `src/app/page.test.tsx` → `src/app/(main)/page.test.tsx`
- `src/app/styleguide/page.tsx` → `src/app/(main)/styleguide/page.tsx`
- `src/app/styleguide/page.test.tsx` → `src/app/(main)/styleguide/page.test.tsx`

`src/app/layout.tsx` (root) NO se tocó: conserva next/font y el fondo
texturizado de la f1.

## Archivos modificados

- `src/components/ui/button.tsx` — prop opcional `href`: renderiza `<Link>`
  con exactamente las mismas clases y trazos crayon (unión discriminada
  `ButtonAsButtonProps | ButtonAsLinkProps`). Lo usan Write/Sign in/Get
  started del nav sin duplicar el crayon (regla de conventions.md). Añadido
  `whitespace-nowrap` al pill (en el diseño los botones son de una línea).
- `src/components/ui/button.test.tsx` — +2 tests del modo link (href, clases
  crayon, variante secondary).
- `src/app/(main)/styleguide/page.tsx` — secciones nuevas "Top Nav" (ambos
  estados, a ancho completo de viewport para comparar 1:1 contra wcsxw;
  `currentPath='/'` fuerza Stories activo como en el diseño) y "Footer".
  El contenido previo quedó envuelto en un `max-w-5xl` (sin cambios).
- `src/app/(main)/styleguide/page.test.tsx` — mock de `next/navigation` + 2
  tests nuevos (sección Top Nav con ambos estados y Stories activo; sección
  Footer con contentinfo, links y copyright).
- `package.json` / `pnpm-lock.yaml` — dependencia nueva `lucide-react`
  (justificada en progress/current.md: el .pen usa iconos lucide — `feather`
  en el logo, `search` en el pill — y features futuras necesitarán más).
- `pnpm-workspace.yaml` — pnpm 11 inyecta un bloque `allowBuilds` al
  instalar; fijado explícitamente a `false` para sharp/unrs-resolver
  (equivale al `ignoredBuiltDependencies` que ya existía).

## Decisiones de diseño

1. **Estado de sesión por prop** (`user?: { name, avatarUrl } | null`,
   default `null`): el .pen solo tiene la variante logueada; la f3 renderiza
   sin sesión en el layout y la f8 conectará Supabase Auth a esta prop.
   Cero imports de Supabase en componentes.
2. **Activo por sección**: `/`→Stories; `/topics`+`/topic/*`→Topics;
   `/authors`+`/author/*`→Authors; `/about`→About; otras rutas sin activo
   (regla documentada en el explore).
3. **`currentPath` opcional en TopNav**: override del pathname solo para el
   showcase de /styleguide (forzar Stories activo como en wcsxw). En runtime
   normal se usa `usePathname()`.
4. **TopNav sin `bg` propio**: el fill `$surface-primary` del .pen ya lo
   aporta el fondo texturizado global del body (f1); un bg opaco taparía el
   paper-grain.
5. **Footer en UNA fila** (logo | links | copyright), como el diseño real
   `lrZTn` — prevalece sobre el texto del acceptance ("columnas"), según lo
   decidido por el leader en el explore.
6. **Geometrías SVG exactas del .pen** (crayon circle, search outline, wavy
   rule) con `preserveAspectRatio='none'` donde el diseño las estira. Cero
   hex: tokens + `--color-crayon` ya existentes.

## Verificación — output de ./init.sh

```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
 Test Files  10 passed (10)
      Tests  52 passed (52)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

(52 unit tests, 10 archivos; incluye los 21 tests nuevos/extendidos de la f3.)

## Comparación visual (implementer)

Protocolo adaptado del explore: `pnpm dev` + screenshots Playwright a
1440×900 con `deviceScaleFactor: 2` (mismas 2x que las referencias).
Capturas guardadas para el reviewer:

| Actual (app) | Referencia (.pen) | Veredicto |
|---|---|---|
| `progress/design-refs/f3-actual-nav-signedin-2x.png` (showcase con sesión) | `wcsxw.png` | ✔ 1:1 — logo crayon+quill+gusblog, Stories con squiggle accent, links Inter 15, search pill con outline crayon, Write primary, avatar con ring crayon, wavy rule inferior |
| `progress/design-refs/f3-actual-nav-signedout-2x.png` (showcase sin sesión) | `wcsxw.png` (estructura) | ✔ — misma composición; actions = Sign in (secondary) + Get started (primary), decisión documentada (no existe frame en el .pen) |
| `progress/design-refs/f3-actual-footer-2x.png` | `lrZTn.png` | ✔ — rule 1px, círculo accent 20px + gusblog Playfair 18/700, Help/Privacy/Terms/RSS Geist 13 muted, © 2026 gusblog a la derecha, padding 120 |
| `progress/design-refs/f3-actual-home-1440.png` (`/` real) | composición wcsxw | ✔ — el layout (main) compone nav arriba (Stories activo) y footer al final; el contenido es el placeholder de bootstrap (Home real = f6) |

Desviaciones conocidas (aceptadas):

- El placeholder de `/` usa `min-h-screen`, así que el footer queda bajo el
  fold a 900px — es el page.tsx de bootstrap, intacto por scope; la f6 lo
  sustituye.
- El círculo "N" en la esquina de las capturas es el devtools de Next en
  modo dev, no parte de la UI.

## Estado

Listo para review. NO marcado como done (lo decide el reviewer/leader).
Sugerencia al reviewer: capturar `/` y `/styleguide` a 1440×900 según el
protocolo del explore y comparar contra `wcsxw.png`/`lrZTn.png`.
