# Review — feature 26 motion_microinteractions

**Veredicto:** APPROVED

## Resumen
Capa de microinteracciones CSS pura (entrada de cards, hover-lift, press del
botón crayon, hover/focus del squiggle del nav, hover de fila de story) sobre
componentes ya verificados. Solo utilidades + `@keyframes` + 3 tokens de
duración/ease en `globals.css`; cero dependencias, cero hex fuera de
`globals.css`, cero estado React que oculte contenido. Bloque
`prefers-reduced-motion: reduce` consolidado (uno solo) que anula TANTO las
View Transitions (f24/f25) como estas microinteracciones.

## Checkpoints (acceptance feature 26)
- A1 — Microinteracciones visibles sin reduced-motion y completamente estáticas
  con reduce (regla global de corte en globals.css): [x]
- A2 — Sin cambios de layout (no CLS) introducidos por las animaciones: [x]
- A3 — Cero hex fuera de globals.css; unit tests no regresan; ./init.sh verde: [x]

## prefers-reduced-motion (foco) — OK
- `globals.css` tiene EXACTAMENTE 1 bloque `@media (prefers-reduced-motion:
  reduce)` (grep `-c` = 1) y 1 bloque `no-preference` (= 1). Consolidación
  confirmada: no hay duplicado.
- El bloque reduce aplica la regla global de corte
  `*, *::before, *::after { animation-duration:.001ms !important;
  animation-iteration-count:1 !important; transition-duration:.001ms !important;
  scroll-behavior:auto !important; }` (globals.css:207-214), que cubre tanto las
  microinteracciones nuevas como cualquier transition/animation de la app, MÁS
  el `::view-transition-group/old/new(*) { animation: none !important }`
  (globals.css:216-220) que mantiene anuladas las View Transitions f24/f25.
  Con reduce todo queda estático.
- Toda la f26 vive bajo `no-preference` (globals.css:119-197), de modo que el
  bloque reduce la anula de golpe.
- E2E `e2e/view-transitions.spec.ts:35` ejercita `emulateMedia({ reducedMotion:
  'reduce' })` y pasa dentro de `./init.sh --full`.

## No-CLS (foco) — OK
- Las animaciones usan EXCLUSIVAMENTE transform/opacity/box-shadow:
  `@keyframes card-rise` (opacity 0→1 + translateY 8px→0), hover-lift
  (translateY -2px + box-shadow), press (translate 2px,3px + box-shadow),
  motion-row (background-color). Ninguna propiedad que reflowe (width/height/
  margin/padding/top/left). El estado final == layout estático previo.
- La entrada es CSS pura con `animation … both` (fill-mode), sin estado React.
  Grep de `useState`/`opacity-0`/`invisible` en los 7 componentes de motion: no
  hay ocultamiento por JS (los `hidden`/`max-md:hidden` hallados son utilidades
  responsive preexistentes; `aria-hidden` es de SVGs decorativos). El contenido
  está siempre presente y visible en reposo.
- 571 unit tests / 107 files verdes → ningún test RTL se rompió por contenido
  inicialmente oculto.

## Cero dependencias / cero hex (foco) — OK
- `git diff HEAD -- package.json pnpm-lock.yaml` vacío → cero deps nuevas.
- `./init.sh` paso 5 verde (cero hex fuera de globals.css) + grep manual sobre
  los 7 componentes y `src/lib/motion/`: sin hex. El press del botón usa
  `var(--shadow-crayon)`/`var(--color-crayon-shadow)`, no literales.
- Sin `console.log`, `as any` ni `eslint-disable` en los archivos tocados.

## Estética papel/crayon (foco) — OK
- Press del botón: `transform: translate(2px, 3px)` desplaza el botón
  EXACTAMENTE sobre su sombra crayon `--shadow-crayon: 2px 3px 0` (offset 2,3
  documentado en design-map.md), colapsando la sombra → feedback táctil fiel al
  efecto crayon del diseño.
- Easing `--ease-micro: cubic-bezier(.22,.61,.36,1)` (ease-out sin overshoot ni
  rebote) y duraciones 180ms (micro) / 420ms (card-in): asentamiento suave, nada
  estridente, coherente con el espíritu papel/crayon.
- Hover de PostCard del feed (sin sombra base) toma `--shadow-crayon` en la
  portada; las cards con sombra base usan `--shadow-featured`. Coherente.

## Arquitectura / capas / tests — OK
- Las microinteracciones son utilidades CSS en `globals.css` (único sitio con
  motion) aplicadas vía clases Tailwind en componentes `ui/` puros; ningún
  componente hace fetching ni toca Supabase. Respeta las 4 capas.
- +9 tests RTL colocados, concretos (asertan clases específicas por rol):
  button (`motion-press`), nav-link (`motion-nav-link`+`hover:text-text-primary`
  y `motion-nav-squiggle`), post-card (entrada/hover-crayon + `motion-cover`),
  featured/author-directory/author-result (`motion-card-rise`/`motion-hover-lift`),
  story-row (`motion-row`). 562 → 571.

## Fidelidad visual (feature de UI/motion)
**APROBADA (con matiz de herramienta, no bloqueante)**
- Las MCP `pencil`/Claude Preview no estaban disponibles como tools en esta
  sesión (igual que para el implementer y para el review de la f25).
- Justificación de que no bloquea AQUÍ: la f26 no cambia ni un pixel de
  layout/color/tipografía/spacing — solo añade transiciones y keyframes de
  transform/opacity/box-shadow. El layout final de cada card/botón es idéntico
  al estático ya verificado contra Pencil en f2/f6/f12/f14/f18/f21/f22. Un
  screenshot estático de Pencil no codifica una microinteracción (hover/press/
  entrada), así que no existe "frame de movimiento" que pixel-comparar aunque la
  tool estuviese cargada. El espíritu del movimiento se ancla en tokens
  derivados del .pen (offset crayon 2,3; ease-out sin overshoot).
- Recomendación (no bloqueante): cuando las MCP pencil + Claude Preview estén
  disponibles, capturar para registro a 1440×900: hover de PostCard (portada con
  sombra crayon + lift), :active del Button (desplazamiento 2,3) y la entrada del
  feed; y a 390×844 confirmar que mobile no regresa.

## Comandos ejecutados
- `./init.sh` → [OK] Entorno listo · cero hex · lint y typecheck limpios ·
  571 passed (107 files).
- `./init.sh --full` → [OK] Supabase arriba · integración verde · build de
  producción OK · E2E Playwright verdes (incl. view-transitions.spec.ts con
  navegación + reducedMotion:'reduce') en desktop-1440 y mobile-390.
- `grep -c 'prefers-reduced-motion: reduce' globals.css` → 1 (bloque
  consolidado).
- `git diff HEAD -- package.json pnpm-lock.yaml` → vacío (cero deps).

## Veredicto final
APPROVED. Todo verde (`./init.sh` y `./init.sh --full`), 571 unit verdes, bloque
reduce consolidado, no-CLS por construcción, cero deps, cero hex, estética
crayon respetada. Procede marcar la feature 26 como `done`.
