# Explore — Componentes core (feature 2: ui_core_components)

> Verificado por el leader el 2026-06-10 con `mcp pencil batch_get` (readDepth 4,
> includePathGeometry) contra `my-blog.ui.lib.pen`. Los subagentes NO tienen
> acceso al MCP pencil: este archivo + los PNG de `progress/design-refs/` son
> la fuente de verdad del diseño para implementer y reviewer.

## Referencias visuales exportadas (usar con Read — son imágenes)

| Archivo | Nodo | Contenido |
|---|---|---|
| `progress/design-refs/gd7Nc.png` | gd7Nc | Frame Components completo (escala 1x) |
| `progress/design-refs/EyXGJ.png` | EyXGJ | Button Primary (2x) |
| `progress/design-refs/jMLFa.png` | jMLFa | Button Secondary (2x) |
| `progress/design-refs/n2Hj0.png` | n2Hj0 | Tag Pill (2x) |
| `progress/design-refs/fT0hS.png` | fT0hS | Avatar (2x) |
| `progress/design-refs/tGju3.png` | tGju3 | Nav Link activo con squiggle (2x) |

## ⚠️ Color crayon NO tokenizado

Los trazos crayon usan `#5B4636` y la sombra `#5B463652` (con alpha). NO están
entre los 16 tokens de la feature 1. Para cumplir "cero hex fuera de
globals.css" hay que definirlos como variables ADICIONALES en
`src/app/globals.css` (p. ej. `--color-crayon: #5B4636` y
`--color-crayon-shadow: #5B463652`) SIN tocar los 16 tokens existentes.

## Button Primary — `EyXGJ` (estructura exacta del .pen)

- Frame: layout horizontal, `alignItems: center`, `justifyContent: center`,
  `gap: 8`, `padding: 12px 24px`, `cornerRadius: $radius-full`,
  `fill: $accent-primary`, `stroke: $text-primary` con
  `strokeAlignment: inner`, sombra outer `#5B463652` offset (2, 3).
- Label: texto "Start writing", `$font-body` (Inter), 15px, weight 600,
  color `#FFFFFF` (blanco — definir var en globals.css si hace falta hex).
- Hijo decorativo "Crayon Outline" (path absoluto, cubre todo el botón):
  - viewBox `0 0 200 48`, stroke `#5B4636`, strokeWidth 2, linecap/linejoin round
  - geometry: `M26 3.5c44-2 99 1.5 146-0.5 16-0.8 25.5 9 25 21-0.5 12-8 21.5-24 20.8-45 2.7-101-1.3-145 0.7-15 0.8-25.5-8.5-24.8-21 0.6-12.5 8.8-20 22.8-21z`
- Hijo decorativo "Crayon Second Pass" (path absoluto):
  - viewBox `0 0 200 48`, stroke `#5B4636`, strokeWidth 1.2, opacity 0.25, linecap round
  - geometry: `M30 6c45-2 95 1 138-1m-136 37.5c48 3 96-1 138 1m25.5-26.5c1.3 5 0.8 13-3 19.5m-187-6c-1.5-4.5-1-13 3-19.5`
- Los paths se estiran al tamaño del botón (en el .pen: width 138/126, height 42
  sobre viewBox 200×48) → en SVG usar `preserveAspectRatio="none"` y
  posicionamiento absoluto inset-0.

## Button Secondary — `jMLFa`

Idéntico a Primary salvo:
- `fill: $surface-card`
- Label "Read more" color `$text-primary` (mismo Inter 15 / 600).
- Mismos dos paths crayon (misma geometría y viewBox).

## Tag Pill — `n2Hj0`

- Frame: `alignItems: center`, `padding: 5px 14px`,
  `cornerRadius: $radius-full`, `fill: $accent-secondary`.
- Label: "Design", `$font-caption` (Geist), 12px, weight 500, `$text-primary`.
- Hijo decorativo "Crayon Tag Outline" (path absoluto):
  - viewBox `0 0 100 26`, stroke `#5B4636`, strokeWidth 1.2, linecap/linejoin round
  - geometry: `M14 1.8c21-1 51 0.8 73-0.2 8-0.4 11.8 4.4 11.4 11.4-0.4 6.5-3.9 11.6-12.4 11.2-24 1.4-50-0.6-71 0.4-8 0.5-13.6-4.1-13.2-11.4 0.3-6.7 4.7-11 12.2-11.4z`

## Avatar — `fT0hS`

- Ellipse 36×36, fill imagen `images/generated-1781129325239.png`
  (disponible en `public/images/generated-1781129325239.png`).
- Props requeridas por la feature: `src`, `size`. Usos en el diseño: 36 (base),
  28 (meta de Post Card). La variante de nav lleva stroke `#5B4636` 1.5
  (opcional vía prop).

## Nav Link — `Kfqg1` y variante activa `tGju3`

- Inactivo (`Kfqg1`): texto `$font-body` (Inter) 15px, weight normal,
  color `$text-secondary`.
- Activo (`tGju3`, "Stories Active"): frame vertical `gap: 3`,
  `alignItems: center`, con:
  - Label: Inter 15px weight 600, color `$text-primary`.
  - "Active Squiggle": path 48×4, viewBox `0 0 48 4`,
    stroke `$accent-primary`, strokeWidth 2, linecap round,
    geometry: `M2 2.2c12-1.4 30 1 44-0.6`.
  - El squiggle se estira al ancho del label (preserveAspectRatio="none").

## Protocolo de fidelidad visual adaptado (sin MCP en subagentes)

1. Implementer: compara su resultado contra los PNG de `progress/design-refs/`
   (Read los abre como imagen) y registra la comparación en
   `progress/impl_ui_core_components.md`.
2. Reviewer: levanta `pnpm dev` (background), captura la app real:
   `pnpm exec playwright screenshot --viewport-size=1440,900 http://localhost:3000/styleguide progress/design-refs/styleguide-actual.png`
   y compara lado a lado contra `progress/design-refs/gd7Nc.png` (estructura,
   tipografías, colores, radius, crayon, squiggle). Veredicto en la sección
   "Fidelidad visual" de `progress/review_ui_core_components.md`.
