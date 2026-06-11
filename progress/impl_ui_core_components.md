# Informe de implementación — Feature 2: ui_core_components

- **Agente:** implementer
- **Fecha:** 2026-06-11
- **Fuente de verdad del diseño:** `progress/explore_ui_core_components.md`
  (estructura exacta del frame Components gd7Nc) + PNGs de
  `progress/design-refs/`.

## Archivos modificados / creados

| Archivo | Cambio |
|---|---|
| `src/app/globals.css` | + 3 vars de color y 1 de sombra dentro de `@theme` (ver decisiones). Los 16 tokens de la feature 1 quedan intactos. |
| `src/components/ui/button.tsx` | **nuevo** — Button primary\|secondary con efecto crayon |
| `src/components/ui/button.test.tsx` | **nuevo** — 6 tests RTL |
| `src/components/ui/tag-pill.tsx` | **nuevo** — TagPill |
| `src/components/ui/tag-pill.test.tsx` | **nuevo** — 5 tests RTL |
| `src/components/ui/avatar.tsx` | **nuevo** — Avatar (props src/alt/size + outlined opcional) |
| `src/components/ui/avatar.test.tsx` | **nuevo** — 5 tests RTL |
| `src/components/ui/nav-link.tsx` | **nuevo** — NavLink con variante activa (squiggle) |
| `src/components/ui/nav-link.test.tsx` | **nuevo** — 4 tests RTL |
| `src/app/styleguide/page.tsx` | + sección "Componentes" con los 5 componentes y sus variantes |
| `src/app/styleguide/page.test.tsx` | + 1 test de la sección Componentes |

## Decisiones de diseño

1. **Colores crayon no tokenizados.** `#5B4636` y `#5B463652` no están entre
   los 16 tokens del .pen. Se definieron como vars ADICIONALES en el `@theme`
   de `globals.css` (`--color-crayon`, `--color-crayon-shadow`), junto con
   `--color-text-inverse: #ffffff` (label blanco del Button Primary, tampoco
   tokenizado). Cero hex fuera de `globals.css` (verificado por init.sh §5).
2. **Sombra crayon centralizada como token de sombra.**
   `--shadow-crayon: 2px 3px 0 var(--color-crayon-shadow)` en `@theme` genera
   la utilidad `shadow-crayon` → el efecto se define UNA vez y se reutiliza
   (convención de docs/conventions.md). Offset (2,3) sin blur, como el .pen.
3. **Stroke interior text-primary** del botón implementado con
   `border border-text-primary` (el border CSS se dibuja hacia dentro del
   border-box ≈ `strokeAlignment: inner`).
4. **Trazos crayon como SVG decorativos** (`aria-hidden`, `pointer-events-none`,
   `absolute inset-0`, `preserveAspectRatio='none'`) con las geometrías
   EXACTAS del explore: Button = viewBox 200×48 con 2 paths (outline w2 +
   second pass w1.2 opacity 0.25); TagPill = viewBox 100×26 path w1.2;
   squiggle de NavLink = viewBox 48×4, stroke `accent-primary` w2. Color vía
   `currentColor` + clase `text-crayon` / `text-accent-primary` (sin hex).
5. **Geometrías fieles al .pen:** paddings 12/24 (`px-6 py-3`) y gap 8 en
   Button; padding 5/14 (`px-3.5 py-[5px]`) en TagPill; Inter 15
   (`text-[15px]`) en Button/NavLink; Geist 12 medium (`text-xs font-medium`)
   en TagPill; gap 3 (`gap-[3px]`) entre label y squiggle.
6. **Avatar:** `next/image` circular con `width/height = size` (default 36;
   28 usado en Post Card meta). El diámetro se fija también con inline style
   porque viene por prop (una clase Tailwind dinámica no sería detectada por
   el scanner); no es un valor mágico de color. Prop `outlined` opcional para
   el stroke crayon 1.5 de la variante de nav (explore).
7. **NavLink:** `next/link` + `aria-current='page'` en la variante activa
   (accesibilidad + hook para tests y para el TopNav de la feature 3).
   Inactivo: Inter 15 normal `text-text-secondary`; activo: semibold
   `text-text-primary` + squiggle estirado al ancho del label.
8. **Sin `"use client"`:** los 4 componentes son presentacionales puros, sin
   estado ni handlers propios (Button propaga `onClick` vía props nativas).
   Ningún componente importa Supabase ni hace fetching.

## Verificación — ./init.sh (modo rápido)

Ejecutado tras todos los cambios. Resultado: **verde**.

```
[OK] node -> v24.13.1 / pnpm -> 11.1.1 / node_modules presente
[OK] pnpm-lock.yaml presente / sin lockfiles npm-yarn
[OK] archivos base del arnés (11/11)
[OK] feature_list.json válido (23 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes — Test Files 6 passed (6) / Tests 26 passed (26)
[OK] Entorno listo.
```

## Comparación visual (protocolo adaptado del explore §final)

Capturas reales: dev server ya corriendo en `http://localhost:3000`
(PID 87677, levantado previamente en esta worktree; queda arriba para el
reviewer). Screenshots con Playwright a viewport 1440×900:
`/tmp/impl-styleguide.png`, `/tmp/impl-styleguide-full.png` y close-ups a
2x/4x por componente (`/tmp/impl-button-primary.png`,
`/tmp/impl-button-secondary.png`, `/tmp/impl-tagpill.png`,
`/tmp/impl-avatar.png`, `/tmp/impl-navlink-active.png`). Comparados con Read
(lado a lado) contra `progress/design-refs/*.png`.

| Componente | Ref | Resultado |
|---|---|---|
| Button Primary | `EyXGJ.png` | **Coincide.** Fill accent-primary, label blanco Inter 15 semibold, pill radius-full, outline crayon ondulado pegado al borde + second pass tenue arriba/abajo, sombra marrón desplazada abajo-derecha (2,3), borde fino oscuro interior. |
| Button Secondary | `jMLFa.png` | **Coincide.** Igual que primary con fill surface-card y label text-primary. |
| Tag Pill | `n2Hj0.png` | **Coincide.** Fondo accent-secondary, pill, Geist 12 medium, trazo crayon fino alrededor. |
| Avatar | `fT0hS.png` | **Coincide.** Misma ilustración (`generated-1781129325239.png`), circular 36×36. |
| Nav Link activo | `tGju3.png` | **Coincide.** "Stories" Inter 15 semibold text-primary con squiggle accent-primary debajo, estirado al ancho del label, trazo 2 con caps redondeados. |
| Nav Link inactivo | `gd7Nc.png` (frame) | **Coincide.** Inter 15 normal text-secondary, sin squiggle. |

Diferencias observadas y por qué:

- **Compresión horizontal del trazo crayon en las esquinas del botón:** el
  path (viewBox 200×48) se estira al ancho real del botón con
  `preserveAspectRatio='none'`, exactamente como hace el .pen (allí el path
  de 200 se renderiza a 138/126 de ancho). Mismo comportamiento que la
  referencia.
- **Textos de ejemplo del styleguide** ("Field Notes", labels de caption,
  alts): no existen en el frame; son contenido de muestra. La composición de
  cada componente sí es la del diseño (permitido por docs/verification.md:
  los textos pueden diferir, la composición no).
- **El styleguide en sí no es un frame del .pen** (es la página interna de
  tokens de la feature 1); la fidelidad evaluada es componente a componente
  contra sus refs individuales y el frame gd7Nc.

## Estado

- Feature 2 implementada y verificada (init.sh verde). Queda `in_progress`
  a la espera del veredicto del reviewer (no la marco done).
- Sin archivos temporales en el repo: scripts y screenshots de la
  comparación viven en `/tmp/`.
