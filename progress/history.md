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
