# AGENTS.md — Mapa de navegación para agentes de IA

> Este archivo es el **punto de entrada** para cualquier agente que trabaje en este
> repositorio. NO es una biblia de reglas: es un **mapa**. Lee solo lo que
> necesites cuando lo necesites (divulgación progresiva).

---

## 1. Antes de empezar (obligatorio)

1. Ejecuta `./init.sh` y verifica que termina sin errores. Si falla, **para**
   y resuelve el entorno antes de tocar código.
2. Lee `progress/current.md` para entender en qué estado quedó la última sesión.
3. Lee `feature_list.json` y elige **una** tarea con estado `pending`. No
   trabajes en más de una a la vez.

## 2. Mapa del repositorio

| Archivo / carpeta | Qué contiene | Cuándo leerlo |
|---|---|---|
| `feature_list.json` | Lista de tareas con estado (pending / in_progress / done) | Siempre, al empezar |
| `progress/current.md` | Estado de la sesión actual | Siempre, al empezar |
| `progress/history.md` | Bitácora append-only de sesiones anteriores | Si necesitas contexto histórico |
| `docs/architecture.md` | Capas Next.js + reglas de calidad del proyecto | Antes de implementar |
| `docs/conventions.md` | TypeScript/React/Tailwind, estilo neostandard, nombres | Antes de escribir código |
| `docs/verification.md` | Los 4 niveles de verificación + protocolo de fidelidad visual | Antes de declarar una tarea como `done` |
| `docs/design-map.md` | Mapa frame Pencil → nodeId → ruta → feature + tokens | Antes de cualquier feature de UI |
| `CHECKPOINTS.md` | Criterios objetivos de "estado final correcto" | Para auto-evaluarte |
| `my-blog.ui.lib.pen` | Fuente de verdad de la UI (**solo vía MCP pencil**) | Features de UI |
| `supabase/` | Migraciones + seed (fuente de verdad de la base de datos) | Features de datos |
| `.claude/agents/` | Definiciones de subagentes (leader, implementer, reviewer) | Si orquestas trabajo |
| `src/` | Código de la aplicación (app router, componentes, lib) | Para implementar |
| `e2e/` | Tests E2E con Playwright | Para verificar flujos |
| `ejemplo-harness-subagentes-main/` | Referencia metodológica. **NO TOCAR** | Nunca para implementar |

## 3. Reglas duras (no negociables)

- **Una sola feature a la vez.** No mezcles cambios de varias tareas en la misma sesión.
- **No declares una tarea `done` sin pruebas verdes.** Ejecuta `./init.sh` y
  asegúrate de que todos los bloques pasan.
- **Solo pnpm.** npm y yarn están prohibidos en este repositorio.
- **El `.pen` solo se lee con MCP pencil.** Nunca con Read/Grep/cat (está cifrado).
- **Las features de UI se implementan contra el frame de Pencil**, no de memoria.
  Busca el nodeId en `docs/design-map.md`.
- **Documenta lo que haces** en `progress/current.md` mientras trabajas, no al final.
- **Deja el repositorio limpio** antes de cerrar la sesión (ver §5).
- **Si no sabes algo, busca en `docs/`** antes de inventarlo.

## 4. Cómo elegir una tarea

```
1. Abre feature_list.json
2. Filtra por status == "pending"
3. Coge la de menor "id"
4. Cambia su status a "in_progress" y guarda
5. Anota en progress/current.md: feature, hora de inicio, plan breve
```

## 5. Cierre de sesión (lifecycle)

Antes de terminar:

1. Ejecuta `./init.sh` — todo verde. (Si la feature tiene flujo de usuario,
   el reviewer también debe haber pasado `./init.sh --full`.)
2. Si la tarea está acabada: marca `status: "done"` en `feature_list.json`.
3. Mueve el resumen de `progress/current.md` al final de `progress/history.md`.
4. Vacía `progress/current.md` dejando solo la plantilla.
5. No dejes archivos temporales, ni `console.log` de debug, ni TODOs sin contexto.

## 6. Si te bloqueas

- Relee la sección relevante de `docs/`.
- Si la herramienta no hace lo que esperas, **no inventes un workaround**:
  documenta el bloqueo en `progress/current.md` y para la sesión.
- Si Supabase local no levanta (`pnpm exec supabase status` falla), el bloqueo
  es de entorno: verifica que Docker esté corriendo antes de reportar.
