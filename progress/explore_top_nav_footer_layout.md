# Explore — Top Nav, Footer y layout raíz (feature 3: top_nav_footer_layout)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get` (readDepth
> 4-5, includePathGeometry) contra `my-blog.ui.lib.pen`. Los subagentes NO
> tienen acceso al MCP pencil: este archivo + los PNG de
> `progress/design-refs/` son la fuente de verdad del diseño para implementer
> y reviewer. Complementa a `progress/explore_ui_core_components.md` (crayon,
> Button, NavLink/squiggle, Avatar — feature 2, ya implementados en
> `src/components/ui/`).

## Referencias visuales exportadas (usar con Read — son imágenes)

| Archivo | Nodo | Contenido |
|---|---|---|
| `progress/design-refs/wcsxw.png` | wcsxw | Top Nav completo 1440px (2x) |
| `progress/design-refs/lrZTn.png` | lrZTn | Sección Footer del frame Home (2x) |

## Top Nav — `wcsxw` (estructura exacta del .pen)

Frame raíz: width 1440, `padding: [20, 64]` (20 vertical / 64 horizontal),
`justifyContent: space_between`, `alignItems: center`,
`fill: $surface-primary`. Cuatro hijos:

### 1. Logo Row `ToQHe` — horizontal, gap 10, alignItems center

- **Logo Mark `ZnFcB`**: frame 32×32, justify/align center, con:
  - "Crayon Circle" `dsK0V`: path ABSOLUTO 32×32 en (0,0),
    viewBox `0 0 32 32`, fill `$accent-primary`, stroke `#5B4636`
    (= `--color-crayon` de globals.css) strokeWidth 1.5, linejoin round,
    geometry:
    `M16 2.2c7-0.7 13.5 4.8 13.8 13.3 0.2 8.5-5.8 14.7-14.1 14.3-7.7-0.3-13.5-5.8-13.3-14 0.2-7.8 6.6-13 13.6-13.6z`
  - Icono "Quill" `Y9aTf`: lucide `feather`, 16×16, fill `#FFFFFF`
    (= var blanca ya definida en globals.css por la feature 2). Centrado
    encima del círculo.
- **Logo Text `LLaXc`**: "gusblog", `$font-heading` (Playfair Display),
  24px, weight 700, `$text-primary`.

### 2. Links `hEmab` — horizontal, gap 32

- Link ACTIVO (patrón "Stories Active" `tGju3`): frame vertical gap 3,
  alignItems center → label Inter 15 weight 600 `$text-primary` + squiggle
  path (viewBox `0 0 48 4`, stroke `$accent-primary`, width 2, linecap round,
  geometry `M2 2.2c12-1.4 30 1 44-0.6`). El squiggle se ESTIRA al ancho del
  label (en el .pen: Stories 48, Topics 45, About 42, Authors 52 px →
  `preserveAspectRatio="none"`, ancho = ancho del texto).
- Links inactivos: ref `Kfqg1` = Inter 15 weight normal `$text-secondary`.
- Los 4 links: Stories (ruta `/`), Topics (`/topics`… por ahora `/topic` no
  existe: usar las rutas del diseño/feature: Stories→`/`, Topics→`/topics`,
  Authors→`/authors`, About→`/about`). El activo se decide por pathname
  (ver "Activo por ruta" abajo).
- Todo esto YA existe como `NavLink` en `src/components/ui/nav-link.tsx`
  (feature 2) — reutilizarlo, no duplicar el squiggle.

### 3. Actions `edRoP` — horizontal, gap 16, alignItems center

- **Search Pill `h7Y7mK`**: frame 170×38, gap 8, alignItems center,
  `padding: [0, 16]`, `cornerRadius: $radius-full`, `fill: $surface-card`:
  - "Crayon Search Outline" `XOMwU`: path ABSOLUTO 170×38 en (0,0),
    viewBox `0 0 320 44`, stroke `#5B4636` 1.2, linecap/linejoin round,
    `preserveAspectRatio="none"`, geometry:
    `M22 3c68-1.5 208 1 276-0.5 12-0.5 19 6.5 18.5 19.5-0.5 11-6.5 19.5-19.5 19-67 2.5-202-0.5-273 1-12 0.6-20.5-6-20-19.5 0.4-12.5 7-18.9 18-19.5z`
  - Icono search (lucide) 15×15 fill `$text-muted`.
  - Placeholder "Search stories…" `$font-caption` (Geist) 13 normal
    `$text-muted`.
  - Para la f3 es un enlace/botón hacia `/search` (la búsqueda real es f14).
- **Write Button `aYnAu`**: instancia de Button Primary (`EyXGJ`) con label
  "Write" y crayon redimensionado a 87×42 → en código: `<Button
  variant="primary">Write</Button>` ya hace esto.
- **Nav Avatar `oif07`**: instancia de Avatar (`fT0hS`) 36px con stroke
  `#5B4636` 1.5 (la prop de borde opcional ya existe en el Avatar de la f2).

### 4. Nav Wavy Rule `gtefR` — separador inferior

Path ABSOLUTO 1440×3 en (0, 79) — es decir, pegado al borde inferior del
nav (alto total del nav ≈ 82px: 20+42+20). viewBox `0 0 1440 3`, stroke
`$border-subtle` 1.2, linecap round, `preserveAspectRatio="none"`, ancho
100% del nav, geometry:
`M0 1.5c240-1 480 1 720 0 240-1 480 1 720 0`

## Estado logueado vs no logueado (decisión documentada)

El .pen SOLO tiene la variante logueada del nav (Write + Avatar): las 39
pantallas instancian `wcsxw` tal cual. No existe frame con "Sign in / Get
started", pero la descripción de la f3 los pide y la f8 dice "TopNav muestra
avatar y Write cuando hay sesión". Decisión:

- `TopNav` recibe una prop opcional de usuario (p. ej.
  `user?: { name, avatarUrl } | null`, default `null`).
- Sin usuario → Actions = Search Pill + `<Button variant="secondary">Sign
  in</Button>` (→ `/signin`) + `<Button variant="primary">Get
  started</Button>` (→ `/signup`). Mismos botones crayon de la f2.
- Con usuario → Actions = Search Pill + Write (primary, → `/write`) +
  Avatar con stroke crayon, fiel a `wcsxw`.
- La f3 NO implementa sesión: el layout raíz renderiza el estado sin usuario.
  La f8 conectará Supabase Auth a esa prop.
- /styleguide debe mostrar AMBOS estados para la verificación visual contra
  `wcsxw.png` (el estado logueado es el comparable 1:1 con el diseño).

## Activo por ruta

- `/` → Stories activo; `/topics` y `/topic/*` → Topics; `/authors` y
  `/author/*` → Authors; `/about` → About. Otras rutas (p. ej. `/search`,
  `/post/*`): ningún link activo (el diseño de Article Reader muestra
  Stories activo solo porque el componente base no fue sobrescrito; los
  frames de Topic/Authors/About SÍ sobreescriben el activo por pantalla →
  la regla real es "activo = sección actual").
- Usar `usePathname()` (client component) — el NavLink de la f2 ya soporta
  la variante activa.

## Footer — `lrZTn` (sección del frame Home `ogQAa`)

Frame vertical, `padding: [0, 120, 48, 120]`, gap 24, width fill:

1. **Footer Rule `b4aDMM`**: rectangle alto 1, width fill,
   fill `$border-subtle` (línea recta, NO wavy).
2. **Footer Row `T3Yaq`**: horizontal, `justifyContent: space_between`,
   alignItems center, width fill, con TRES bloques:
   - **Footer Logo `N2sL9`** (gap 8, alignItems center): "Mark" `xOYhy` =
     ellipse 20×20 fill `$accent-primary` (SIN stroke crayon, es un círculo
     liso) + "gusblog" `$font-heading` 18 weight 700 `$text-primary`.
   - **Footer Links `gQYr3`** (gap 24, alignItems center): Help, Privacy,
     Terms, RSS — `$font-caption` (Geist) 13 normal `$text-muted`. Sin rutas
     reales: enlaces `href="#"` o `<span>` accesibles (decisión del
     implementer, pero sin romper a11y).
   - **Copyright `Cmffx`**: "© 2026 gusblog", Geist 13 normal `$text-muted`.

Nota: el acceptance dice "columnas de links + copyright", pero el diseño
real (fuente de verdad) es UNA fila: rule + (logo | links | copyright).
Implementar lo del diseño.

## Layout raíz y pantallas auth

- Verificado en el .pen: las 5 pantallas auth desktop (Sign In `WLzu1`,
  Create Account `c5vZ7X`, Reset Password `BBocL`, Check Your Email
  `c7b1zI`, New Password `r4RbTx`) NO tienen ni Top Nav ni Footer — son
  solo 2 paneles (ilustración 620px | formulario) a pantalla completa.
- El resto de pantallas desktop instancian el Nav arriba; el Footer aparece
  en los frames de página (Home lo tiene al final del flujo vertical).
- Implementación sugerida (decisión final del implementer, sin App Router
  hacks frágiles): route group `(main)` con `layout.tsx` que compone
  `<TopNav /> {children} <Footer />`, y route group `(auth)` sin nav/footer.
  El root layout conserva fuentes + fondo texturizado (ya hechos en la f1)
  y NO debe perder el bloque actual de `next/font`.
- El fondo texturizado global (surface-primary + paper-grain multiply) ya lo
  aplica `globals.css` (f1) — no duplicarlo en el layout.

## Protocolo de fidelidad visual adaptado (sin MCP en subagentes)

1. Implementer: compara su resultado contra `progress/design-refs/wcsxw.png`
   y `lrZTn.png` (Read los abre como imagen) y registra la comparación en
   `progress/impl_top_nav_footer_layout.md`.
2. Reviewer: levanta `pnpm dev` (background), captura la app real a 1440px:
   `pnpm exec playwright screenshot --viewport-size=1440,900
   http://localhost:3000/styleguide
   progress/design-refs/topnav-actual.png` (y/o `/` si ya compone el
   layout) y compara lado a lado contra `wcsxw.png` + `lrZTn.png`
   (estructura, padding 20/64, tipografías, squiggle, crayon del search
   pill, wavy rule, footer row). Veredicto en la sección "Fidelidad visual"
   de `progress/review_top_nav_footer_layout.md`.
3. El leader hace la comparación final contra el frame Home (`ogQAa`) vía
   `pencil get_screenshot` antes de cerrar la feature.
