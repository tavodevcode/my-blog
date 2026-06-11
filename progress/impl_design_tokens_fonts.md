# Informe de implementación — Feature 1: design_tokens_fonts

- **Fecha:** 2026-06-10
- **Agente:** implementer
- **Estado:** implementada, pendiente de review (NO marcada done)

## Archivos modificados / creados

| Archivo | Cambio |
|---|---|
| `src/app/globals.css` | Reescrito: bloque `@theme` con los 16 tokens exactos + fondo global texturizado |
| `src/app/layout.tsx` | Carga de Playfair Display, Inter y Geist con `next/font/google`, variables aplicadas en `<html>` |
| `src/app/styleguide/page.tsx` | **Nuevo.** Página /styleguide con swatches de colores, radios y tipografías |
| `src/app/styleguide/page.test.tsx` | **Nuevo.** 4 tests RTL de la página |
| `vitest.setup.ts` | Añadido `afterEach(cleanup)` de RTL (fix de arnés, ver Decisiones) |
| `progress/current.md` | Bitácora de la sesión |

Sin dependencias nuevas (todo con `next/font` que viene con Next).

## Cobertura de los criterios de acceptance

1. **16 tokens exactos en globals.css** — bloque `@theme` con los 9 colores
   (`#d4916e`, `#c4cfde`, `#f3ebe2`, `#fbf6ef`, `#c5beb6`, `#1a1a1a`,
   `#3d3d3d`, `#6b6b6b`, `#c5beb6`) y 4 radios (6/8/12/9999 px), más bloque
   `@theme inline` con las 3 fuentes. Valores copiados 1:1 de
   `progress/explore_design_tokens.md` (salida verificada de
   `pencil get_variables`); coinciden con la tabla de `docs/design-map.md`.
2. **Fuentes vía next/font** — `layout.tsx` carga `Playfair_Display`, `Inter`
   y `Geist` de `next/font/google` con variables `--font-playfair-display`,
   `--font-inter`, `--font-geist`; `@theme inline` las expone como
   `--font-heading` / `--font-body` / `--font-caption` y genera las utilidades
   `font-heading|body|caption`, usadas en /styleguide.
3. **Body con surface-primary + textura multiply** — regla `body` en
   globals.css: `background-color: var(--color-surface-primary)` +
   `background-image: url('/images/paper-grain.png')` +
   `background-blend-mode: multiply` (según Paper Texture Swatch `TaE0U`).
4. **Test unit de swatches** — `page.test.tsx` verifica 9 listitems en la
   lista "Color tokens", uno por token, cada uno con su clase `bg-<token>`;
   además: 4 muestras de radios, 3 muestras de fuentes con su clase de token,
   y h1 con `font-heading`.
5. **./init.sh verde** — ver salida abajo (incluye check de cero hex fuera de
   globals.css).

## Decisiones de diseño

- **`@theme` (estático) para colores y radios, `@theme inline` para fuentes**:
  las fuentes referencian variables que next/font define en `<html>`; con
  `inline` las utilidades resuelven `var(--font-playfair-display)` donde se
  usa (un `var()` en `:root` no vería la variable del elemento). Verificado en
  el CSS compilado: las 16 variables se emiten en `:root` y
  `.font-heading { font-family: var(--font-playfair-display), serif }`.
- **Variables de next/font con nombre propio** (`--font-playfair-display`…)
  y mapeo a los tokens en el `@theme`: patrón canónico Tailwind 4 + next/font;
  `--font-heading|body|caption` quedan expuestos como variables CSS reales.
- **Import alias `Playfair_Display as PlayfairDisplay`** para cumplir la regla
  camelcase de neostandard sin renombrar el export de next/font.
- **Estilo del body en globals.css** (no clases en layout): el fondo
  texturizado es global y pertenece al mismo archivo que los tokens.
- **Fix de arnés en `vitest.setup.ts`**: con `globals: false` RTL no registra
  su auto-cleanup y los renders se acumulaban entre `it`s (3 tests fallaban
  por elementos duplicados). Se añadió `afterEach(cleanup)` explícito;
  beneficia a todos los tests futuros.
- **Revertido `pnpm-workspace.yaml`**: pnpm 11 escribió un scaffold
  `allowBuilds` con placeholders inválidos como efecto colateral de ejecutar
  scripts; fuera de scope y dañino, se restauró con `git checkout`.

## Salida de ./init.sh (final)

```
[OK] node / pnpm / node_modules / lockfiles / archivos base
[OK] feature_list.json válido (23 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes
     Test Files  2 passed (2)
     Tests       5 passed (5)
[OK] Entorno listo. Puedes empezar a trabajar.
```

## Tests

- `src/app/styleguide/page.test.tsx` (4 tests, verdes):
  - renderiza un swatch por cada uno de los 9 tokens de color
  - renderiza una muestra por cada uno de los 4 tokens de radio
  - renderiza una muestra por cada fuente con su clase de token aplicada
  - el título principal usa la fuente heading (Playfair Display)
- `src/app/page.test.tsx` (bootstrap, sigue verde).

## Verificación runtime (evidencia, `next dev` + curl en puerto 3789)

- `GET /styleguide` → **HTTP 200**; el HTML contiene exactamente los 9
  `data-testid="swatch-<token>"` (uno por color).
- `<html>` lleva las 3 clases de variable de next/font
  (playfair_display/inter/geist `*-module__*__variable`).
- CSS servido contiene:
  - `--color-accent-primary: #d4916e` (y el resto de tokens en `:root`)
  - `--font-heading: var(--font-playfair-display), serif`
  - `--font-playfair-display: "Playfair Display", "Playfair Display Fallback"`
    (ídem Inter y Geist → las fuentes se descargaron y generaron fallback
    ajustado; sin errores de fetch en el log de dev)
  - `body { background-color: var(--color-surface-primary); background-image:
    url('/images/paper-grain.png'); background-blend-mode: multiply; … }`
- `GET /images/paper-grain.png` → HTTP 200.
- Dev server detenido tras la verificación; sin procesos colgando.

## Fidelidad visual

- /styleguide **no tiene frame propio** en el .pen (no aparece en
  `docs/design-map.md`), así que no hay screenshot de referencia que comparar
  1:1. La fidelidad de esta feature es de **valores**: los 16 tokens se
  validaron carácter a carácter contra `progress/explore_design_tokens.md`
  (salida real de `get_variables`) y la textura sigue la spec del componente
  Paper Texture Swatch `TaE0U` (paper-grain.png + multiply).
- Este implementer no tiene acceso a los MCP pencil/preview; si el reviewer
  dispone de ellos, puede contrastar los swatches renderizados contra
  `get_variables` y el swatch `TaE0U`.

## Pendiente para el reviewer

- Validar tokens de globals.css contra `progress/explore_design_tokens.md`.
- Confirmar criterios de acceptance y, si aprueba, el cierre (done +
  history.md) según el protocolo.
