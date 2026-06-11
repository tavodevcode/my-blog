# Review — feature 2 (ui_core_components)

**Veredicto:** APPROVED

- **Agente:** reviewer
- **Fecha:** 2026-06-11
- **Insumos:** `feature_list.json` (feature 2), `progress/impl_ui_core_components.md`,
  `progress/explore_ui_core_components.md` (fuente de verdad del diseño),
  PNGs en `progress/design-refs/`, docs de architecture/conventions/verification,
  `CHECKPOINTS.md`.

## Acceptance criteria — evidencia

### 1. Button variant primary|secondary fiel a EyXGJ/jMLFa ✅
`src/components/ui/button.tsx`:
- `variant: 'primary' | 'secondary'`; primary `bg-accent-primary` + label
  `text-text-inverse`, secondary `bg-surface-card` + `text-text-primary`
  (fills por token, exactos al explore).
- Padding 12/24 (`px-6 py-3`), gap 8 (`gap-2`), `rounded-full` (radius-full).
- Sombra crayon offset (2,3) sin blur vía token `--shadow-crayon: 2px 3px 0
  var(--color-crayon-shadow)` (utilidad `shadow-crayon`) — definida UNA vez y
  reutilizada, como exige docs/conventions.md.
- Stroke interior `text-primary`: `border border-text-primary` (border CSS se
  dibuja hacia dentro ≈ strokeAlignment inner). Correcto.
- Los 2 paths SVG crayon cotejados carácter a carácter contra el explore:
  - Outline: `M26 3.5c44-2 99 1.5 146-0.5...` viewBox `0 0 200 48`, strokeWidth 2,
    linecap/linejoin round → idéntico.
  - Second pass: `M30 6c45-2 95 1 138-1m-136 37.5...` strokeWidth 1.2,
    opacity 0.25, linecap round → idéntico.
  - `preserveAspectRatio='none'` + `absolute inset-0` (estirado al botón como
    en el .pen), `aria-hidden`, `pointer-events-none`, color vía `currentColor`
    + `text-crayon` (sin hex).
- Label Inter 15/600 (`font-body text-[15px] font-semibold`) → explore.

### 2. TagPill / Avatar / NavLink ✅
- `tag-pill.tsx`: `bg-accent-secondary`, `rounded-full`, padding 5/14
  (`px-3.5 py-[5px]`), Geist 12 medium (`font-caption text-xs font-medium
  text-text-primary`). Path crayon `M14 1.8c21-1 51 0.8 73-0.2...`
  viewBox `0 0 100 26`, w1.2 → idéntico al explore.
- `avatar.tsx`: `next/image` circular (`rounded-full object-cover`), props
  `src`/`alt`/`size` (default 36, base del .pen), `outlined` opcional con
  stroke crayon 1.5 (`border-[1.5px] border-crayon`). El inline style de
  width/height es dimensional por prop (no es color ni valor mágico de
  diseño) — justificado en comentario; aceptable.
- `nav-link.tsx`: `next/link`, Inter 15 (`font-body text-[15px]`); inactivo
  `text-text-secondary` weight normal; activo `font-semibold
  text-text-primary` + squiggle `M2 2.2c12-1.4 30 1 44-0.6` viewBox `0 0 48 4`,
  stroke `text-accent-primary` w2 linecap round, estirado al ancho del label
  (`preserveAspectRatio='none'`, `w-full`), gap 3 (`gap-[3px]`) → idéntico al
  explore. Accesibilidad: `aria-current='page'` solo en activo. ✅

### 3. Tests RTL colocados, verifican resultados concretos ✅
- `button.test.tsx` (6): rol+nombre, clases por variante (incl. negativos),
  estructura del SVG (viewBox, 2 paths, stroke-widths 2/1.2, opacity 0.25),
  propagación type/onClick, disabled no dispara onClick.
- `tag-pill.test.tsx` (5): label, clases token, padding 5/14, SVG crayon,
  className adicional sin perder base.
- `avatar.test.tsx` (5): `getByRole('img')` por alt, circular, 36 default,
  size 28 custom (attrs + style), outlined on/off.
- `nav-link.test.tsx` (4): rol link + href, inactivo sin aria-current ni
  squiggle, activo con aria-current/semibold, SVG squiggle accent-primary.
- Ninguno es un test de "no explota": todos comprueban roles, atributos y
  clases concretas (queries por rol > testid, según docs/conventions.md).

### 4. Componentes en /styleguide + comparación visual del implementer ✅
- `src/app/styleguide/page.tsx`: sección "Componentes" con Button (2
  variantes), TagPill (x2), Avatar (36 | 28 | outlined) y NavLink
  (activo | inactivo). Test de la sección en `page.test.tsx` (roles y
  variantes concretas).
- La comparación visual del implementer está registrada en
  `progress/impl_ui_core_components.md` (tabla componente a componente
  contra EyXGJ/jMLFa/n2Hj0/fT0hS/tGju3/gd7Nc, con diferencias explicadas).

### 5. Cero hex fuera de globals.css; ./init.sh verde ✅
- `grep -rInE '#[0-9a-fA-F]{3,8}' src/` excluyendo globals.css → 0 matches.
- `git diff src/app/globals.css`: SOLO adiciones (`--color-crayon`,
  `--color-crayon-shadow`, `--color-text-inverse`, `--shadow-crayon`); los 16
  tokens de la feature 1 intactos byte a byte. Los colores crayon no están
  tokenizados en el .pen (documentado en el explore) → vars adicionales en
  globals.css es la solución correcta.
- `./init.sh` ejecutado por el reviewer: **verde** (lint limpio, typecheck
  limpio, Test Files 6 passed / Tests 26 passed, cero hex, arnés 11/11,
  exit 0). No hay flujo de usuario nuevo → `--full` no requerido.

## Fidelidad visual

**APROBADA**

- Capturas propias del reviewer (no me fié del implementer):
  - `progress/design-refs/styleguide-actual.png` — full page
    `http://localhost:3000/styleguide` a 1440×900 (Playwright).
  - Close-ups a 2x por componente (clips Playwright en /tmp) comparados con
    Read lado a lado contra `progress/design-refs/*.png`.
- Frame de referencia: Components `gd7Nc` (+ exports 2x EyXGJ, jMLFa, n2Hj0,
  fT0hS, tGju3).

| Componente | Ref | Veredicto |
|---|---|---|
| Button Primary | EyXGJ.png | Coincide: fill terracota accent-primary, label blanco Inter semibold, pill, outline crayon ondulado + second pass tenue, sombra marrón (2,3) abajo-derecha, borde fino oscuro interior. |
| Button Secondary | jMLFa.png | Coincide: fill crema surface-card, label oscuro, mismo crayon/sombra/pill. |
| Tag Pill | n2Hj0.png | Coincide: fondo azul-gris accent-secondary, pill, label Geist 12 oscuro, trazo crayon fino perimetral. |
| Avatar | fT0hS.png | Coincide: misma ilustración (generated-1781129325239.png), recorte circular. |
| Nav Link activo | tGju3.png | Coincide: "Stories" semibold text-primary con squiggle terracota debajo, estirado al ancho del label, caps redondeados. |
| Nav Link inactivo | gd7Nc.png | Coincide: Inter 15 normal text-secondary, sin squiggle. |

- Desviaciones de layout/color/tipografía: **ninguna evidente**. Los textos de
  muestra del styleguide difieren del frame (permitido por
  docs/verification.md §4: los textos pueden diferir, la composición no).
- Nota: /styleguide no es un frame del .pen; la fidelidad se evalúa
  componente a componente, que es lo que define la feature 2.

## Arquitectura y convenciones

- Capa `components/ui/` pura: sin fetching, sin Supabase, sin estado; sin
  `"use client"` (presentacionales; correcto según docs/architecture.md §1).
- Nombres kebab-case en archivos, PascalCase en componentes, alias `@/` en
  imports del styleguide. Neostandard (lint verde).
- Crayon y squiggle implementados UNA sola vez (Button/TagPill/NavLink cada
  uno define su propio trazo del .pen; la sombra está centralizada en el
  token `shadow-crayon`) — cumple la regla anti-copia ad hoc.
- Sin console.log, sin TODO/FIXME en `src/`.
- Sin dependencias nuevas. Solo pnpm (`pnpm-lock.yaml` único lockfile).
- `git status`: cambios limitados a `src/components/ui/*`, styleguide,
  globals.css y `progress/*`. `ejemplo-harness-subagentes-main/` intacto.

## Checkpoints

- C1: [x] Arnés completo (11/11 en init.sh) y `./init.sh` exit 0.
- C2: [x] Solo la feature 2 en `in_progress`; `progress/current.md` describe
      la sesión activa; los tests de las features done pasan.
- C3: [x] Capas respetadas; cero hex fuera de globals.css; nadie importa
      `@supabase/supabase-js`; sin console.log/TODO; solo pnpm-lock.yaml;
      `ejemplo-harness-subagentes-main/` sin modificar. (RLS: N/A, aún no
      hay migraciones — feature 4.)
- C4: [x] Test colocado junto a cada componente; lint y typecheck limpios;
      26 tests unitarios verdes; veredicto de fidelidad visual registrado en
      este archivo. (E2E: N/A, sin flujo de usuario en esta feature.)
- C5: [x] Sin archivos sin trackear sospechosos (los untracked son el código
      nuevo de la feature y los informes de progress/; las capturas del
      reviewer viven en /tmp salvo `styleguide-actual.png`, que es evidencia
      del protocolo). Pendiente del leader al cerrar: entrada en
      `progress/history.md` y feature 2 → `done`.

## Cambios requeridos

Ninguno.
