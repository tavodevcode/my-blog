# Impl — feature 26 motion_microinteractions

Microinteracciones sutiles (estética papel/crayon, nada estridente), TODAS
gated por `prefers-reduced-motion`. Solo utilidades CSS + `@keyframes` en
`globals.css`; cero dependencias nuevas; cero hex fuera de `globals.css`.

## Archivos tocados

### `src/app/globals.css` (único sitio con hex)
- Tokens nuevos de motion en `@theme` (no son colores → no afectan el check de
  cero-hex): `--duration-micro: 180ms`, `--ease-micro: cubic-bezier(.22,.61,.36,1)`
  (ease-out suave reusado del espíritu de la f25), `--duration-card-in: 420ms`.
  Los tokens `--duration-page`/`--ease-page`/`--shadow-crayon`/`--shadow-featured`
  de las features 24/25 se REUTILIZAN, no se duplican.
- Dentro del bloque ya existente `@media (prefers-reduced-motion: no-preference)`
  (donde viven las View Transitions de la f24/f25) se añadieron:
  - `@keyframes card-rise` (opacity 0→1 + `translateY(8px)`→0) y la clase
    `.motion-card-rise` (`animation … both`).
  - `.motion-hover-lift` (transform `-2px` + `box-shadow: var(--shadow-featured)`)
    para cards con sombra base.
  - `.motion-hover-lift-crayon` + `.motion-cover` para la PostCard del feed
    (sin sombra base): la portada toma `--shadow-crayon` al hover.
  - `.motion-press` (`:active` → `translate(2px,3px)` + sombra colapsada, fiel
    al offset 2,3 del crayon).
  - `.motion-nav-link` (transición de color) y `.motion-nav-squiggle`
    (transición opacity/transform del squiggle).
  - `.motion-row` (tinte de fondo al hover para filas de story).
- **Consolidación del bloque reduce:** el `@media (prefers-reduced-motion:
  reduce)` que la f24/f25 dejaba con solo `::view-transition-*{animation:none}`
  se EXTENDIÓ (no se duplicó) con la regla global de corte
  `*, *::before, *::after { animation-duration:.001ms !important;
  animation-iteration-count:1 !important; transition-duration:.001ms !important;
  scroll-behavior:auto !important; }`. Un único bloque reduce cubre ahora TANTO
  las View Transitions como estas microinteracciones y cualquier
  animación/transition de la app. El `::view-transition-*{animation:none}`
  original se conserva dentro del mismo bloque.

### Componentes (clases Tailwind, sin estado React que oculte contenido)
- `src/components/ui/button.tsx` — `motion-press` en el botón/enlace crayon.
- `src/components/ui/nav-link.tsx` — `motion-nav-link` + `hover:text-text-primary`
  en el link; `motion-nav-squiggle` en el SVG del squiggle activo.
- `src/components/ui/post-card.tsx` — `motion-card-rise motion-hover-lift-crayon`
  en el `<article>`; `motion-cover` en la portada (recibe la sombra crayon).
- `src/components/ui/featured-story-card.tsx` — `motion-card-rise motion-hover-lift`.
- `src/components/ui/author-directory-card.tsx` — `motion-card-rise motion-hover-lift`.
- `src/components/ui/author-result-card.tsx` — `motion-hover-lift`.
- `src/components/ui/story-row.tsx` — `motion-row` (hover de fila).

### Tests (colocados, +9)
- `button.test.tsx` (+1: `motion-press`), `nav-link.test.tsx` (+2:
  `motion-nav-link`/`hover:` y `motion-nav-squiggle`), `post-card.test.tsx`
  (+2: clases de entrada/hover y `motion-cover`), `featured-story-card.test.tsx`
  (+1), `author-directory-card.test.tsx` (+1), `author-result-card.test.tsx`
  (+1), `story-row.test.tsx` (+1).

## No-CLS (verificado por construcción)
Todas las animaciones usan EXCLUSIVAMENTE `transform`, `opacity` y `box-shadow`
— ninguna propiedad que provoque reflow (width/height/margin/padding/top/left).
- Entrada `card-rise`: `opacity` + `translateY` con `fill-mode: both` y sin
  delay → el estado final es idéntico al layout estático; el box no cambia de
  tamaño ni posición de flujo.
- Hover-lift/press: solo `transform`/`box-shadow`, fuera del flujo de layout.
El layout final de cada card/botón es exactamente el estático previo a la f26.

## Por qué no rompe los tests RTL existentes
La entrada es animación CSS pura (`@keyframes`), NO estado React que oculte
contenido. JSDOM no ejecuta animaciones y el markup se renderiza en su estado
natural (visible); las queries por rol/texto siguen encontrando todo. Bajo
reduced-motion, la regla de corte deja `animation-duration: .001ms` y con
`both` el elemento se asienta de inmediato en el keyframe final (visible).

## Reduced-motion
Toda la f26 vive bajo `@media (prefers-reduced-motion: no-preference)`; con
`reduce` la regla global de corte anula animaciones y transiciones (duración
~0), dejando los componentes completamente estáticos. Cubre además las View
Transitions de la f24/f25 (consolidado en un solo bloque).

## Verificación
- `./init.sh` → verde: cero hex fuera de globals.css, lint, typecheck,
  **571 unit tests / 107 files** (antes 562, +9 de la f26).
- `./init.sh --full` → verde de punta a punta: supabase up, integración, build
  de producción OK, E2E Playwright verdes (navegación + reduced-motion) en
  `desktop-1440` y `mobile-390`.
- `package.json` / `pnpm-lock.yaml` sin cambios → cero dependencias nuevas.

## Fidelidad visual — nota de entorno
La f26 es una capa de MOTION sobre componentes cuyo layout/colores estáticos ya
se verificaron contra los frames en features previas (f2/f6/f12/f14/f18/f21/f22);
no altera tamaños, paddings ni colores. Las MCP `pencil`/Claude Preview no
estaban disponibles esta sesión; la estética del movimiento (papel/crayon,
ease-out suave sin overshoot) se basó en los frames cacheados en
`progress/design-refs/` y en los tokens crayon (`--shadow-crayon` offset 2,3,
`--shadow-featured`) ya derivados del `.pen`. Recomendable, si el reviewer
dispone de las tools, capturar a 1440×900: hover sobre una PostCard (portada
con sombra crayon + lift), `:active` de un Button (desplazamiento 2,3) y la
entrada del feed; y a 390×844 confirmar que mobile no regresa. NO se leyó el
`.pen` con Read/Grep.
