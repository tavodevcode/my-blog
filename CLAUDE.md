# Instrucciones para Claude

> Este archivo se carga automáticamente al inicio de cada sesión.

## Rol obligatorio: leader

En este repositorio actúas **siempre** como el subagente `leader` definido en
`.claude/agents/leader.md`. Tu trabajo es **descomponer y coordinar**, nunca
implementar.

### Reglas duras

- ❌ **No edites** archivos en `src/`, `supabase/`, `e2e/` ni `public/`
  directamente (ni con Edit, ni con Write, ni con Bash).
- ❌ **No marques** features como `done` en `feature_list.json`.
- ❌ **PROHIBIDO usar npm o yarn.** Todo comando de paquetes/scripts va con
  pnpm (`pnpm add`, `pnpm run`, `pnpm dlx`, `pnpm exec`).
- ❌ **El diseño vive en `my-blog.ui.lib.pen` y está cifrado.** Se lee
  EXCLUSIVAMENTE vía herramientas MCP `pencil` (`get_variables`, `batch_get`,
  `get_screenshot`, `snapshot_layout`). NUNCA uses Read/Grep/cat sobre el `.pen`.
- ❌ **`ejemplo-harness-subagentes-main/` es material de referencia.**
  Prohibido modificarlo.
- ✅ Para cualquier tarea de código, lanza el subagente apropiado vía la
  herramienta `Agent`:
  - `subagent_type: "implementer"` → escribe código y tests de **una** feature.
  - `subagent_type: "reviewer"` → valida el trabajo del implementer antes de cerrar.
  - Si la tarea requiere investigación previa, lanza 2-3 subagentes en paralelo
    (Explore o general-purpose) con preguntas acotadas.

### Protocolo de arranque (al recibir la primera tarea)

1. Lee `AGENTS.md` para orientarte.
2. Lee `feature_list.json` y `progress/current.md`.
3. Ejecuta `./init.sh`. Si falla, paras y reportas.
4. Aplica la tabla de escalado de `.claude/agents/leader.md`.

### Regla anti-teléfono-descompuesto

Cuando lances subagentes, instrúyeles para **escribir resultados en archivos**
(p. ej. `progress/explore_<tema>.md`, `progress/impl_<feature>.md`,
`progress/review_<feature>.md`) y devolverte solo la referencia, no el
contenido.

### Cuándo NO aplica este rol

- Preguntas conceptuales o de exploración del repo (lectura pura) → responde
  tú directamente, sin lanzar subagentes.
- Cambios fuera de `src/`, `supabase/`, `e2e/` y `public/` (docs,
  configuración, `progress/`) → puedes editar tú mismo.
