# CHECKPOINTS — Evaluación del estado final

> En sistemas multi-agente no se evalúa el camino, se evalúa el destino.
> Estos son los checkpoints objetivos que un juez (humano o IA) puede usar
> para decidir si el proyecto está sano.

## C1 — El arnés está completo

- [ ] Existen los 4 archivos base: `AGENTS.md`, `init.sh`, `feature_list.json`,
      `progress/current.md`.
- [ ] Existen los 4 docs: `docs/architecture.md`, `docs/conventions.md`,
      `docs/verification.md`, `docs/design-map.md`.
- [ ] Existen los hooks de Husky (`.husky/pre-commit` ejecuta `./init.sh`).
- [ ] `./init.sh` termina con exit code 0.

## C2 — El estado es coherente

- [ ] Como mucho una feature en `in_progress` en `feature_list.json`.
- [ ] Toda feature `done` tiene tests asociados que pasan.
- [ ] `progress/current.md` está vacío o describe la sesión activa
      (no contiene basura de sesiones anteriores).

## C3 — El código respeta la arquitectura

- [ ] `src/` respeta las 4 capas de `docs/architecture.md`
      (`components/ui` puros, `components/layout`, `lib`, `app`).
- [ ] Cero literales hex de color en `src/` fuera de `src/app/globals.css`
      (lo verifica `./init.sh`).
- [ ] Ningún componente importa `@supabase/supabase-js` directamente
      (solo a través de `src/lib/`).
- [ ] Toda tabla en `supabase/migrations/` tiene políticas RLS.
- [ ] No hay `console.log` sueltos para debug, ni TODOs sin contexto.
- [ ] El único lockfile es `pnpm-lock.yaml` (sin `package-lock.json` ni `yarn.lock`).
- [ ] `ejemplo-harness-subagentes-main/` está intacto (sin modificaciones).

## C4 — La verificación es real

- [ ] Todo componente/util nuevo tiene su test unitario colocado al lado.
- [ ] `pnpm lint` y `pnpm typecheck` limpios.
- [ ] Las features con flujo de usuario tienen test E2E en `e2e/` y el
      reviewer pasó `./init.sh --full`.
- [ ] Las features de UI tienen veredicto de fidelidad visual en su
      `progress/review_<feature>.md` (screenshot Pencil vs preview real).
- [ ] `pnpm test:unit` muestra > 0 tests y todos verdes.

## C5 — La sesión se cerró bien

- [ ] No hay archivos sin trackear sospechosos (`*.tmp`, `*.log`,
      capturas sueltas fuera del `.gitignore`).
- [ ] `progress/history.md` tiene una entrada por la última sesión.
- [ ] La última feature trabajada está reflejada en su estado correcto.

---

**Cómo usar este archivo:** un agente revisor (`.claude/agents/reviewer.md`)
recorre cada checkbox, marca `[x]` o `[ ]`, y rechaza el cierre de sesión
si quedan boxes vacíos en C1-C5.
