# gusblog

> A quiet corner of the internet where writers share essays, field notes and
> small wonders.

Blog literario estilo Medium, construido con la metodología
**harness-subagents** (ver `ejemplo-harness-subagentes-main/` como referencia
del patrón). La UI es idéntica al diseño Pencil `my-blog.ui.lib.pen`.

## Stack

- **Next.js** (App Router) + **TypeScript estricto**
- **Tailwind CSS 4** (tokens del diseño en `src/app/globals.css`)
- **Supabase** local (Postgres + Auth) vía CLI + Docker
- **pnpm** (npm/yarn prohibidos) · **ESLint neostandard** (sin Prettier) · **Husky**
- Tests: **Vitest** + Testing Library · **Playwright** (desktop 1440 / mobile 390)

## Arranque rápido

```bash
pnpm install
pnpm exec supabase start   # requiere Docker
./init.sh                  # verificación del arnés (debe quedar verde)
pnpm dev                   # http://localhost:3000
```

Servicios locales: Studio `:54323` · Mailpit `:54324` (captura los emails).

## Cómo se trabaja en este repo

El repositorio es el sistema de estado. El flujo lo orquesta el agente
`leader` (ver `CLAUDE.md`):

1. `feature_list.json` define el scope (una feature `in_progress` máximo).
2. Un `implementer` ejecuta UNA feature con sus tests, leyendo el diseño
   vía MCP `pencil` (`docs/design-map.md` tiene el mapa de frames).
3. Un `reviewer` valida contra `CHECKPOINTS.md` + fidelidad visual.
4. `./init.sh` verde es condición para cualquier cierre; la bitácora vive
   en `progress/`.

Empieza por `AGENTS.md`.
