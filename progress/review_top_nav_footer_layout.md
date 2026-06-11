# Review — feature 3 (top_nav_footer_layout)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Sin acceso al MCP pencil en esta sesión: fidelidad
> visual verificada contra `progress/design-refs/wcsxw.png` y `lrZTn.png`
> (exportes 2x del leader) + specs exactas de
> `progress/explore_top_nav_footer_layout.md`. El leader hará la comparación
> final contra el frame Home (ogQAa) vía pencil antes de cerrar.

## Checkpoints

- C1: [x] — 4 archivos base + 4 docs presentes (init.sh los verifica),
  `.husky/pre-commit` ejecuta `./init.sh`, `./init.sh` exit 0.
- C2: [x] — exactamente 1 feature `in_progress` (la 3, correcto: NO está
  marcada done); features done con tests verdes (re-ejecutados: 52 unit +
  47 int); `progress/current.md` describe solo la sesión activa.
- C3: [x] — capas respetadas: `TopNav`/`Footer` en `components/layout/`
  reciben datos por props (prop `user`, cero fetching, cero Supabase);
  `(main)/layout.tsx` y `(auth)/layout.tsx` son composición pura; `Button`
  sigue siendo puro en `ui/`. Cero hex fuera de globals.css (grep + init.sh).
  Cero imports de `@supabase/supabase-js` en `src/components/` y `src/app/`
  (grep). Sin console.log ni TODOs. Único lockfile: `pnpm-lock.yaml`.
  `ejemplo-harness-subagentes-main/` y `my-blog.ui.lib.pen` intactos
  (git status limpio para ambos).
- C4: [x] — tests colocados al lado de cada archivo nuevo:
  `top-nav.test.tsx` (15 tests: landmark nav, logo, 4 links, activo por
  pathname con mock de next/navigation en 6 casos incl. `/topic/*` y
  `/author/*`, sin activo en `/post/*`, override `currentPath`, search pill,
  ambos estados de sesión, wavy rule), `footer.test.tsx` (contentinfo, logo,
  links por rol, copyright), `(main)/layout.test.tsx` (composición +
  default sin sesión) y `(auth)/layout.test.tsx` (sin nav ni contentinfo).
  Accesibilidad por rol en todos. Lint y typecheck limpios.
  `pnpm test:unit`: 10 files / 52 tests verdes.
- C5: [x] — sin archivos sospechosos: los PNG nuevos viven en
  `progress/design-refs/` (mismo patrón que features 1-2); `history.md`
  tiene entrada por la última sesión cerrada (f5) — la entrada de la f3 se
  añade al cerrar esta sesión, como siempre; estado de la f3 correcto
  (`in_progress` hasta este veredicto).

## Verificación ejecutada (por el reviewer, no de oídas)

- `./init.sh` → verde (52/52 unit).
- `./init.sh --full` → verde completo: Supabase local arriba, integración
  12 files / 47 tests, **build de producción OK** (sanity check clave tras
  mover `page.tsx` y `/styleguide` a `(main)`) y E2E verdes.
- `pnpm test:int` independiente → 47/47 (las features done 4/5 no regresan).

## Fidelidad visual (features de UI)

**APROBADA**

- Frames comparados: Top Nav `wcsxw` (vía `progress/design-refs/wcsxw.png`,
  1440px @2x) y Footer `lrZTn` (`lrZTn.png`, @2x) contra la app real:
  `pnpm dev` + Playwright a 1440×900 (deviceScaleFactor 2 para los
  showcases). Capturas del reviewer:
  - `progress/design-refs/review-f3-styleguide.png` (full page 1440)
  - `progress/design-refs/review-f3-home.png` (`/` real)
  - `progress/design-refs/review-f3-nav-signedin-2x.png` (comparable 1:1
    con wcsxw)
  - `progress/design-refs/review-f3-nav-signedout-2x.png`
  - `progress/design-refs/review-f3-footer-2x.png`
  Además: crops con zoom 2x región a región (logo, links, actions, search
  pill, avatar) lado a lado contra la referencia.
- Geometría medida en el DOM real (getBoundingClientRect/computedStyle):
  - Nav: 1440 de ancho, `padding: 20px 64px` → **exacto** a la spec [20, 64].
  - Logo a x=64, alto 32 (Logo Mark 32×32) → exacto.
  - Search Pill: **170×38 exactos**, outline crayon XOMwU estirado
    (viewBox 320×44, preserveAspectRatio none), icono search 15px muted,
    placeholder Geist 13 muted, enlaza a `/search` → exacto.
  - Footer: `padding: 0px 120px 48px` → **exacto** a la spec [0,120,48,120];
    UNA fila space-between (círculo liso 20px accent-primary + gusblog
    Playfair 18/700 | Help/Privacy/Terms/RSS Geist 13 muted | © 2026
    gusblog), rule recta 1px border-subtle. Coincide con lrZTn (el diseño
    es una fila; prevalece sobre el "columnas" del acceptance, decisión ya
    documentada por el leader en el explore).
- Comparación pixel a pixel por regiones (signed-in vs wcsxw): logo crayon
  circle + quill blanco + gusblog Playfair 24/700 ✔; 4 links Inter 15 con
  Stories activo (semibold + squiggle accent estirado al ancho del label,
  posiciones x con desviación ≤ 5px) ✔; search pill con outline crayon
  wobbly idéntico ✔; Write primary con doble trazo crayon ✔; avatar 36 con
  ring crayon ✔; wavy rule inferior presente (gtefR, viewBox 1440×3,
  preserveAspectRatio none, border-subtle — verificado además por test) ✔.
- Estado sin sesión: Search Pill + Sign in (secondary → /signin) +
  Get started (primary → /signup), misma composición — conforme a la
  decisión documentada (no existe frame en el .pen) ✔.
- Route groups verificados en `/` real: nav arriba (Stories activo) +
  contenido + footer; `(auth)/layout.tsx` sin nav ni contentinfo (test).
- Root layout intacto (next/font + fondo texturizado de la f1): diff vacío
  sobre `src/app/layout.tsx` y `globals.css`.

**Desviaciones (no bloqueantes):**

1. Altura de los botones crayon: Write/Get started renderizan a ~49px vs
   42px del diseño (el .pen redimensiona el crayon de EyXGJ a 87×42; el
   ancho sí clava: 89 vs 87). Consecuencia: nav total ~89px vs ~82px. Es
   herencia del `Button` de la f2 (ya APPROVED contra EyXGJ con `py-3`) y
   el explore del leader sancionó usar ese Button tal cual para el nav.
   Si se quiere clavar los 42px, es un ajuste de line-height/padding del
   Button de la f2, fuera del scope de la f3.
2. En `/` el footer queda bajo el fold a 900px porque el placeholder de
   bootstrap usa `min-h-screen` — intacto por scope, lo sustituye la f6.

## Observaciones menores (sin acción requerida)

- `src/components/ui/tag-pill.test.tsx`: cambio de formato (coma final)
  no mencionado en el informe del implementer; es fix de estilo neostandard,
  inocuo.
- El informe dice "14 tests RTL" en top-nav.test.tsx; son 15 (9 `it` + 6
  casos del `it.each`). A favor, no en contra.
- `pnpm-workspace.yaml`: bloque `allowBuilds` inyectado por pnpm 11, fijado
  explícitamente a `false` (equivalente al `ignoredBuiltDependencies`
  existente). Justificado en current.md.
- Dependencia nueva `lucide-react` justificada en `progress/current.md`
  (el .pen usa iconos lucide: feather, search), conforme a architecture.md.

## Cambios requeridos

Ninguno.
