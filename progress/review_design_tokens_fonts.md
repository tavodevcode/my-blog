# Review — feature 1 (design_tokens_fonts)

**Veredicto:** APPROVED

- **Fecha:** 2026-06-10
- **Agente:** reviewer (solo lectura; sin acceso a MCP pencil — la fuente de
  verdad de tokens es `progress/explore_design_tokens.md`, verificada por el
  leader con `pencil get_variables` contra el .pen real)
- **Archivos revisados:** `src/app/globals.css`, `src/app/layout.tsx`,
  `src/app/styleguide/page.tsx`, `src/app/styleguide/page.test.tsx`,
  `vitest.setup.ts`, `feature_list.json`, `progress/*`

## Acceptance criteria (evidencia)

### 1. Los 16 tokens exactos en globals.css — CUMPLE

Comparación 1:1 contra `progress/explore_design_tokens.md` (salida exacta de
`get_variables`) y la tabla de `docs/design-map.md`:

| Token | .pen (explore) | globals.css | Match |
|---|---|---|---|
| accent-primary | #D4916E | #d4916e | OK |
| accent-secondary | #C4CFDE | #c4cfde | OK |
| surface-primary | #F3EBE2 | #f3ebe2 | OK |
| surface-card | #FBF6EF | #fbf6ef | OK |
| surface-secondary | #C5BEB6 | #c5beb6 | OK |
| text-primary | #1A1A1A | #1a1a1a | OK |
| text-secondary | #3D3D3D | #3d3d3d | OK |
| text-muted | #6B6B6B | #6b6b6b | OK |
| border-subtle | #C5BEB6 | #c5beb6 | OK |
| radius-md | 6 | 6px | OK |
| radius-lg | 8 | 8px | OK |
| radius-xl | 12 | 12px | OK |
| radius-full | 9999 | 9999px | OK |
| font-heading | Playfair Display | next/font Playfair_Display → `--font-heading` | OK |
| font-body | Inter | next/font Inter → `--font-body` | OK |
| font-caption | Geist | next/font Geist → `--font-caption` | OK |

(Hex en minúsculas: valor de color idéntico, CSS es case-insensitive.)

Verificado además en el **CSS compilado servido** por el dev server (curl,
verificación propia del reviewer, no la palabra del implementer): las 9
variables `--color-*`, los 4 `--radius-*` y los 3 `--font-*` aparecen con
esos valores exactos.

### 2. next/font expone --font-heading/--font-body/--font-caption — CUMPLE

- `src/app/layout.tsx:5-18`: `Playfair_Display`, `Inter`, `Geist` de
  `next/font/google` con variables `--font-playfair-display` / `--font-inter`
  / `--font-geist`, aplicadas en `<html>` (línea 31).
- `src/app/globals.css:32-36`: `@theme inline` mapea
  `--font-heading: var(--font-playfair-display), serif`, etc.
- Runtime (curl a `GET /styleguide`, HTTP 200): `<html>` lleva las 3 clases
  `*-module__*__variable` de next/font; el CSS servido contiene los 3
  mapeos; las utilidades `font-heading|body|caption` se usan en la página.

### 3. Body con surface-primary + paper-grain multiply — CUMPLE

- `src/app/globals.css:42-48`: `background-color:
  var(--color-surface-primary)` + `background-image:
  url('/images/paper-grain.png')` + `background-blend-mode: multiply`
  (spec del Paper Texture Swatch `TaE0U` en `docs/design-map.md`).
- Regla presente en el CSS compilado servido; `GET /images/paper-grain.png`
  → HTTP 200 (asset existe, 130 KB).

### 4. Test unit: un swatch por token de color — CUMPLE

- `src/app/styleguide/page.test.tsx`: 4 tests verdes. El primero verifica
  9 listitems en la lista "Color tokens" y que cada `swatch-<token>` lleva
  su clase `bg-<token>`; además radios (4), fuentes (3, con clase de token)
  y h1 con `font-heading`. Asserts concretos, no smoke vacío.
- Test colocado junto al componente (convención cumplida). Queries por
  rol/label donde hay semántica; testid solo para los divs de color (sin rol
  semántico posible) — aceptable según la jerarquía de `docs/conventions.md`.
- Runtime: el HTML servido contiene exactamente los 9
  `data-testid="swatch-<token>"` (verificado con grep sobre curl).

### 5. ./init.sh verde — CUMPLE (ejecutado por el reviewer)

Exit code 0. Incluye: pnpm-lock único, cero hex fuera de globals.css,
`pnpm lint` limpio, typecheck limpio, 5 tests unit verdes (2 files).

## Arquitectura y convenciones

- `/styleguide` es Server Component puro en `app/`, composición sin datos:
  respeta las 4 capas. `layout.tsx` solo carga fuentes y compone.
- Cero hex fuera de globals.css (grep propio: ninguno). Sin
  `@supabase/supabase-js` en componentes (aún no hay imports de Supabase).
- Sin `console.log`, sin TODOs, sin lockfiles npm/yarn, sin uso de npm/yarn.
- `ejemplo-harness-subagentes-main/` intacto (git status limpio en ese path).
- Estilo neostandard OK (lint verde); kebab-case y nombres correctos.
- `vitest.setup.ts` (+`afterEach(cleanup)`): fix de arnés legítimo y bien
  justificado (RTL no auto-limpia con `globals: false`); fuera de `src/`,
  documentado en informe y bitácora.
- `feature_list.json`: solo `pending → in_progress` en feature 1. El
  implementer NO la marcó done (correcto).
- Diff de git sin cambios fuera de scope.

## Checkpoints

- C1: [x] — archivos base, docs, husky presentes; `./init.sh` exit 0.
- C2: [x] — exactamente 1 feature `in_progress`; ninguna `done` aún;
  `progress/current.md` describe la sesión activa.
- C3: [x] — capas respetadas; cero hex fuera de globals.css; sin
  supabase-js directo; sin migraciones aún (RLS n/a); sin console.log/TODO;
  solo pnpm-lock.yaml; ejemplo de referencia intacto.
- C4: [x] — test colocado con asserts concretos; lint+typecheck limpios;
  5 tests unit > 0 verdes; sin flujo de usuario (E2E/--full no aplican);
  veredicto de fidelidad registrado abajo.
- C5: [x] — sin archivos basura sin trackear (los untracked son la feature y
  los informes de progress); `history.md` tiene la entrada del bootstrap y
  recibirá la de esta sesión al cierre (posterior a este review); feature 1
  en estado correcto (`in_progress` hasta el cierre). Ver observación 1.

## Fidelidad visual

**APROBADA (modalidad valores — sin frame de referencia)**

- `/styleguide` no tiene frame en el .pen (no aparece en
  `docs/design-map.md`): no existe screenshot Pencil contra el que comparar
  composición. La fidelidad exigible en esta feature es **de valores**.
- Verificación realizada: los 16 tokens comparados carácter a carácter contra
  `progress/explore_design_tokens.md` (salida real de `get_variables`
  verificada por el leader) — 16/16 idénticos — y contra el CSS compilado
  realmente servido (curl propio del reviewer). Textura conforme a la spec
  del componente `TaE0U` (paper-grain.png + multiply sobre surface-primary).
- Desviaciones: ninguna evidente.

## Observaciones menores (no bloqueantes)

1. **Dev server colgado en :3000** (PID 72189, arrancado 21:28:50 durante la
   sesión del implementer, sirviendo este worktree) pese a que el informe
   dice "sin procesos colgando" (el implementer reporta haber usado y cerrado
   el puerto 3789). No es un archivo en git ni afecta a ningún criterio.
   Recomendación: matarlo al cerrar la sesión.
2. El CSS servido por ese dev server contiene una regla `body { font-family:
   var(--font-inter)... }` residual de caché HMR (no existe en
   `globals.css` actual; la regla nueva la pisa en cascada y resuelve al
   mismo valor). Desaparece con build/arranque limpio. No es defecto del
   código fuente.

## Cambios requeridos

Ninguno.
