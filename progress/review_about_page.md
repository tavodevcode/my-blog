# Review — feature 16 (about_page)

**Veredicto:** APPROVED

> Reviewer, 2026-06-12. Sin MCP pencil en esta sesión: fidelidad visual
> verificada contra `progress/design-refs/m30S7a.jpeg` (export del leader);
> la comparación final vía pencil la hace el leader al cerrar.

## Checkpoints

- C1: [x] — arnés completo; `./init.sh` exit 0 (ejecutado por mí).
- C2: [x] — exactamente 1 feature `in_progress` (la 16, NO marcada `done`);
  `progress/current.md` describe la sesión activa de la f16.
- C3: [x] — `about/page.tsx` es composición pura en `app/` (Server
  Component, sin `"use client"`, sin fetching: página 100% estática, sin
  capa de datos — correcto según el explore); cero hex fuera de
  `globals.css` (verificado por `./init.sh` y por grep directo sobre los
  archivos nuevos); ningún import de `@supabase/supabase-js`; sin
  `console.log` ni TODOs; único lockfile `pnpm-lock.yaml`;
  `ejemplo-harness-subagentes-main/` y `my-blog.ui.lib.pen` intactos
  (git status limpio en ambos); sin dependencias nuevas.
- C4: [x] — test RTL colocado `page.test.tsx` (7 tests con copy exacto,
  roles y tokens, no smoke tests); E2E `e2e/about.spec.ts`; el caso "About
  activo en /about" ya cubierto en `top-nav.test.tsx` (`it.each` con
  `['/about', 'About']`); `./init.sh` Y `./init.sh --full` verdes
  (ejecutados por mí, ver Verificación); veredicto visual abajo.
- C5: [x] — sin archivos temporales sospechosos; los untracked son los
  artefactos esperados de la f16 (informes + capturas en
  `progress/design-refs/`, mismo patrón que f13–f15); `history.md` tiene
  la entrada de la sesión anterior (f15); estado de la f16 correcto
  (`in_progress`, la cierra el leader).

## Verificación ejecutada (por el reviewer)

- `./init.sh` → **VERDE**: cero hex, lint, typecheck, unit
  **65 files / 334 tests passed**.
- `./init.sh --full` → **VERDE**: Supabase local arriba, test:int verdes,
  build de producción OK, suite E2E completa verde.
- Re-ejecución específica `pnpm exec playwright test e2e/about.spec.ts` →
  **1 passed (desktop-1440), 1 skipped (mobile-390, f22)**. E2E previos sin
  regresiones (suite completa dentro de `--full`).
- Higiene de puertos: dev temporal propio en **:3001** para la captura,
  matado al terminar (verificado `lsof`: 3001 y 3000 libres; el dev del
  usuario en :3000 no estaba escuchando durante la revisión y no se tocó).

## Criterios específicos F16

1. **Copy exacto del explore** — ✓. Hero (kicker "ABOUT GUSBLOG", h1
   "A quiet corner of the internet", intro literal), 3 values con títulos,
   descripciones e iconos correctos (`heart-handshake`, `feather`, `bird`),
   numbers 2,400 / 18k / 1 estáticos (precedente trust line f6 — no es
   hallazgo), CTA "Pull up a chair". Cotejado línea a línea
   `page.tsx` ↔ `explore_about_page.md` y verificado por los 7 tests RTL.
2. **CTAs** — ✓. `Start writing` (primary) → `/write`, `Read stories`
   (secondary) → `/`. Verificado en RTL (hrefs + variantes por clase),
   en E2E y en la captura.
3. **Tests** — ✓. RTL colocado junto a la página; E2E de navegación verde
   re-ejecutado; suite previa verde.
4. **init.sh + --full + captura** — ✓ (ver arriba y abajo).
5. **Cero hex / .pen intacto / no done** — ✓ en los tres puntos.

## Fidelidad visual (vs m30S7a.jpeg)

**APROBADA**

- Frame comparado: About Page (`m30S7a`) a 1440 full-page.
- Captura propia: `progress/design-refs/review-f16-about.png`
  (dev en :3001) + crop del nav a 1440×200 para verificar el squiggle.
- Estructura y orden idénticos: Nav → Hero (kicker/h1/intro/About Plate) →
  Our quiet terms (3 cards) → Numbers → Pull up a chair → Footer.
- **About activo en el nav con squiggle**: confirmado en los píxeles
  (subrayado ondulado accent bajo "About", peso activo) y por
  `aria-current="page"` en el E2E.
- About Plate: misma ilustración (library), rotación leve en el mismo
  sentido que el diseño, stroke + sombra crayon, esquinas redondeadas. ✓
- Values: cards surface-card + grain, mark circular accent-secondary con
  stroke crayon e icono correcto por card, Playfair en títulos. ✓
- Numbers: Playfair grande accent-primary + labels muted. ✓
- CTA: primary crayon + secondary outline, tamaños y orden del diseño. ✓
- Desviaciones: **ninguna evidente** de layout, color o tipografía.
  Diferencias aceptadas: (a) nav en estado anónimo (Sign in / Get started)
  vs nav con sesión del diseño (Write + avatar) — estado de sesión, no de
  la página, mismo criterio que features previas; (b) badge "N" de Next.js
  dev tools en la captura — artefacto del dev server, no de la página.

## Observación no bloqueante

- La geometry del crayon circle (path viewBox `0 0 32 32`) está ahora
  duplicada en 4 archivos: `top-nav.tsx`, `auth-mail-mark.tsx`,
  `auth-form-panel.tsx` y `about/page.tsx` (ValueMark). La regla "una sola
  vez" de `docs/conventions.md` lista explícitamente el efecto crayon de
  botones y el squiggle (ambos sí compartidos vía `Button`/`NavLink`), no
  este mark, y los 3 usos previos se aprobaron en su día — no bloquea.
  Candidato a extraer un `CrayonCircleMark` compartido si aparece un 5º uso.

## Cambios requeridos

Ninguno.

## Pendiente para el leader

- Comparación final vía MCP pencil (`get_screenshot('m30S7a')`) contra
  `review-f16-about.png` / `impl-f16-about-1440.png`.
- Marcar la feature 16 `done` y commit.
