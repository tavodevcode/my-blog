# Verificación — Cómo demostrar que el trabajo funciona

> Regla de oro: **el agente no dice "funciona", lo demuestra**.
> Toda feature termina con evidencia ejecutable, no con afirmaciones.

## Niveles de verificación

### Nivel 1 — Lint + Typecheck (obligatorio, siempre)

```bash
pnpm lint        # ESLint con neostandard (estilo) + eslint-config-next
pnpm typecheck   # tsc --noEmit, TypeScript estricto
```

### Nivel 2 — Tests unitarios (obligatorio, siempre)

Todo componente o util nuevo tiene su test colocado al lado
(`componente.test.tsx`). Sin red, sin Docker.

```bash
pnpm test:unit
```

### Nivel 3 — Tests de integración (obligatorio en features de datos)

`*.int.test.ts` corren contra Supabase **local** (Docker arriba). Verifican
queries, RLS y seed reales — sin mocks.

```bash
pnpm exec supabase status   # si falla: pnpm exec supabase start
pnpm db:reset               # estado determinista desde migrations + seed
pnpm test:int
```

### Nivel 4 — E2E con Playwright (obligatorio en features con flujo de usuario)

Flujos completos contra `pnpm dev` + Supabase local, en dos viewports
(`desktop-1440` y `mobile-390`).

```bash
pnpm e2e
```

## Protocolo de fidelidad visual (obligatorio en features de UI)

1. Busca en `docs/design-map.md` el `nodeId` del frame de la feature.
2. Obtén la referencia: `mcp pencil get_screenshot(nodeId)`.
3. Levanta la app y captura lo real: `mcp Claude_Preview preview_start` sobre
   `http://localhost:3000/<ruta>`, `preview_resize` a 1440×900 (o 390×844
   para mobile), `preview_screenshot`.
4. Compara: estructura y orden de secciones, tipografías (Playfair/Inter/Geist),
   colores token a token, radius, efecto crayon, squiggle, textura de papel.
   Los **textos pueden diferir** (vienen del seed); la **composición no**.
5. Criterio de aprobación: sin desviaciones evidentes de layout, color o
   tipografía. El reviewer registra su veredicto en
   `progress/review_<feature>.md`, sección "Fidelidad visual".

## El verificador ejecutable

```bash
./init.sh          # rápido (~30-60s): entorno, arnés, lint, typecheck, unit
./init.sh --full   # + supabase status, test:int, build, e2e (requiere Docker)
```

- `./init.sh` verde es condición necesaria para **cualquier** cierre.
- `./init.sh --full` verde es condición necesaria para cerrar features con
  flujo de usuario (lo ejecuta el reviewer).

## Anti-patrones (no hacer)

- ❌ "He añadido la pantalla, debería verse bien." → falta el protocolo visual.
- ❌ Implementar una pantalla **sin abrir el frame en Pencil**.
- ❌ Comparar de memoria, sin screenshots lado a lado.
- ❌ Aprobar fidelidad visual sin levantar el preview.
- ❌ Test que solo verifica que el componente no explota. → tiene que
  comprobar el resultado concreto (roles, textos, atributos).
- ❌ Mockear Supabase en tests de integración. → usa la instancia local real.
- ❌ Marcar la feature como `done` sin pasar `./init.sh`.

## Verificación final antes de cerrar

```bash
./init.sh           # debe terminar con [OK] Entorno listo
```

Si `./init.sh` está rojo, **no** marques nada como `done`. Anota el bloqueo
en `progress/current.md` con estado `blocked` en `feature_list.json`.
