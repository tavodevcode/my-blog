# Bitácora histórica (append-only)

> Cada vez que se cierra una sesión, su resumen se añade aquí.
> No edites entradas anteriores. Solo añades al final.

---

## 2026-06-10 — Bootstrap del proyecto
- **Agente:** Claude (Fable 5), sesión de bootstrap supervisada.
- **Stack decidido:** Next.js 16 (App Router) + TypeScript estricto + Tailwind 4 + Supabase local (CLI + Docker) + pnpm (npm/yarn prohibidos) + ESLint neostandard (sin Prettier) + Husky (pre-commit = ./init.sh) + Vitest/Testing Library + Playwright (desktop-1440 / mobile-390, Chromium).
- **Cambios:** scaffold Next.js en la raíz (`src/`, configs); arnés completo (CLAUDE.md, AGENTS.md, CHECKPOINTS.md, feature_list.json con 23 features, init.sh con modo --full, docs/{architecture,conventions,verification,design-map}.md, progress/, .claude/agents/{leader,implementer,reviewer}.md, .claude/settings.json con hooks pnpm); Supabase init + stack local validado (.env.example con claves locales deterministas, Mailpit :54324, Studio :54323); `images/` copiadas a `public/images/`; placeholder + 1 test unit + 1 smoke E2E.
- **Diseño:** nodeIds y 16 tokens de `my-blog.ui.lib.pen` verificados vía MCP pencil y registrados en `docs/design-map.md` (19 frames desktop + 18 mobile + componentes).
- **Verificación:** `./init.sh` verde (8 bloques) y `./init.sh --full` verde (12 bloques, incluye db local, build de producción y E2E contra `pnpm dev`).
- **Cierre:** arnés listo. Próximo: feature 1 (`design_tokens_fonts`) vía leader → implementer → reviewer.

---

## 2026-06-10 — Feature 1: design_tokens_fonts — DONE
- **Agentes:** leader → implementer → reviewer (APPROVED).
- **Qué se hizo:** bloque `@theme` en `src/app/globals.css` con los 16 tokens exactos del .pen (9 colores, 4 radios, 3 fuentes; verificados 1:1 contra `pencil get_variables`, evidencia en `progress/explore_design_tokens.md`); fuentes Playfair Display / Inter / Geist vía `next/font/google` en `src/app/layout.tsx` expuestas como `--font-heading` / `--font-body` / `--font-caption` (`@theme inline`); body con `surface-primary` + textura `public/images/paper-grain.png` con `background-blend-mode: multiply`; nueva ruta `/styleguide` (Server Component puro) con swatches de todos los tokens; 4 tests RTL colocados (`src/app/styleguide/page.test.tsx`). Fix de arnés: `afterEach(cleanup)` en `vitest.setup.ts` (RTL no auto-limpia con `globals: false`).
- **Verificación:** `./init.sh` verde (lint, typecheck, 5 tests unit, cero hex fuera de globals.css); runtime verificado por implementer y reviewer (curl: 9 swatches, fuentes y textura servidas). Fidelidad visual aprobada en modalidad valores (sin frame Pencil para /styleguide): 16/16 tokens idénticos.
- **Informes:** `progress/impl_design_tokens_fonts.md` (implementer) y `progress/review_design_tokens_fonts.md` (reviewer, veredicto APPROVED, sin cambios requeridos).
- **Cierre:** feature 1 → `done` en feature_list.json. Próximo: feature 2 (`ui_core_components`).
