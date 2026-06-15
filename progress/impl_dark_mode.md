# Feature 27 — dark_mode (implementación)

> Dark mode AUTOMÁTICO por `prefers-color-scheme: dark`, sin toggle. Segunda
> paleta de tokens en `globals.css` (único sitio con hex permitido).

## Fuente de la paleta

- **MCP `pencil` NO disponibles esta sesión** (no aparecen en el toolset; mismas
  caídas documentadas en features 24-26). No pude ejecutar
  `get_editor_state`/`get_variables` para comprobar si el `.pen` define tokens
  dark.
- En consecuencia, la paleta dark es **DERIVADA**. Criterio: invertir la
  *calidez* del beige papel/crayon a tonos **marrón cálido oscuro** (no gris
  frío), manteniendo la estética de la app. Cada valor está justificado abajo.

## Archivos modificados

- `src/app/globals.css`
  - Nuevo token en `@theme`: `--color-text-on-light: #1a1a1a` (label oscuro fijo
    para superficies que son claras en ambos temas; no es uno de los 16 tokens
    light, no se redefine en dark).
  - Nuevo bloque `@media (prefers-color-scheme: dark) { :root { ... } }` que
    **redefine** solo los tokens de color que lo necesitan. Los 16 tokens light
    del `@theme` quedan intactos.
  - Override del `body` en dark: `background-blend-mode: soft-light` para la
    textura `paper-grain.png`.
- `src/components/ui/tag-pill.tsx`
  - `default`/`featured` (fills accent claros en ambos temas) → label
    `text-text-on-light` (oscuro fijo). `muted` (surface-secondary, que invierte
    con el tema) → label `text-text-primary`. Antes los tres compartían
    `text-text-primary`, que en dark (crema) fallaba AA sobre los accents claros.
- `src/components/ui/tag-pill.test.tsx`
  - Asserts de color por tono actualizados (on-light en default/featured,
    text-primary en muted).
- `e2e/dark-mode.spec.ts` (nuevo)
  - `colorScheme: 'dark'` en Home y en un post: fondo oscuro (luminancia <0.1) y
    texto claro (>0.6), feed sin regresión. + caso `light` que confirma que la
    paleta light queda intacta. Corre en desktop-1440 y mobile-390.

## Paleta dark final (cada token y su origen)

| Token | Light | Dark | Origen | Notas |
|---|---|---|---|---|
| `--color-surface-primary` | #f3ebe2 | **#1c1714** | derivado | fondo página, marrón muy oscuro cálido |
| `--color-surface-card` | #fbf6ef | **#25201b** | derivado | card, un peldaño más claro que el fondo |
| `--color-surface-secondary` | #c5beb6 | **#3a342d** | derivado | zonas secundarias / pill muted |
| `--color-text-primary` | #1a1a1a | **#f1e8dd** | derivado | crema cálida |
| `--color-text-secondary` | #3d3d3d | **#d8cdbf** | derivado | |
| `--color-text-muted` | #6b6b6b | **#a89e90** | derivado | |
| `--color-text-inverse` | #ffffff | **#2b251f** | derivado | label sobre accents claros + bg de inputs |
| `--color-border-subtle` | #c5beb6 | **#4a443c** | derivado | separador sutil (decorativo) |
| `--color-crayon` | #5b4636 | **#caa07e** | derivado | trazo/squiggle, beige tostado claro |
| `--color-crayon-shadow` | #5b463652 | **#00000066** | derivado | sombra crayon densa sobre oscuro |
| `--shadow-crayon` | (igual fórmula) | recomputa con crayon-shadow dark | derivado | |
| `--shadow-featured` | negros 0.03/0.06 | **#00000040 / #0000006b** | derivado | sombras más densas sobre oscuro |
| `--color-accent-primary` | #d4916e | **sin cambio** | — | se usa como `text-accent-primary` sobre oscuro → debe seguir claro |
| `--color-accent-secondary` | #c4cfde | **sin cambio** | — | fill de pill default; label oscuro encima |
| `--color-text-on-light` | #1a1a1a | **sin cambio** | derivado (token nuevo) | label oscuro fijo de pills sobre accents claros |
| radios (4) | — | sin cambio | — | no son colores |

### Por qué los accents NO se redefinen
`accent-primary` se usa en dos modos: (a) `text-accent-primary`/iconos/squiggle
sobre fondo **oscuro** → necesita quedarse claro (#d4916e da 6.83 sobre
surface-primary); (b) como **fill** con label encima (botón primary, pill
featured, tab auth). Oscurecerlo rompería (a) — verificado: #854e33 como texto
sobre surface-primary da solo 2.65. Por eso se mantiene claro y los labels de
pill usan `--color-text-on-light` (oscuro fijo).

## Contraste WCAG AA (cálculo manual)

No hay `axe`/`jest-axe` en el repo y no puedo añadir dependencias (la feature 28
introducirá la auditoría axe). Ratios calculados con la fórmula WCAG 2.x
(luminancia relativa). AA: texto normal ≥ 4.5:1, texto grande / componentes UI ≥ 3:1.

Sobre **surface-primary** (#1c1714):
- text-primary **14.66** · text-secondary **11.34** · text-muted **6.73** · accent-primary **6.83**

Sobre **surface-card** (#25201b):
- text-primary **13.32** · text-secondary **10.30** · text-muted **6.12** · accent-primary **6.21**

Sobre **surface-secondary** (#3a342d, pill muted en dark):
- text-primary **10.14** · text-muted **4.66**

Labels sobre fills claros (accents sin cambio):
- text-on-light / accent-secondary **11.05** · text-on-light / accent-primary **6.69**
- text-inverse(dark) / accent-primary (label botón primary) **6.69**

Inputs `bg-text-inverse` (#2b251f) en dark:
- text-primary tecleado **12.49** · placeholder text-muted **5.74**

Crayon (decorativo, no texto) sobre surface-primary: **7.48** (visible).
border-subtle (decorativo) sobre surface-primary: 1.85 — suficiente para una
línea sutil; no es texto, no requiere AA.

**Conclusión: todos los pares texto/superficie cumplen AA-normal (≥4.5);
los elementos de UI/icono cumplen ≥3:1.**

## Ajuste de la textura paper-grain

En light el `body` usa `background-blend-mode: multiply` (el grano oscurece el
beige). Sobre fondo oscuro `multiply` apagaría el grano por completo, así que en
el bloque dark se cambia a **`soft-light`**: aclara levemente el grano para que
el papel se intuya como relieve sutil sin emblanquecer el fondo. No se usa
`opacity` en el `body` (afectaría al texto); el control de intensidad lo da el
blend-mode.

## Verificación

- `./init.sh` **verde**: cero hex fuera de globals.css, lint, typecheck,
  **571 unit / 107 files** (sin regresión).
- `./init.sh --full` **verde de punta a punta**: supabase, integración, build de
  producción y **E2E completos** (incl. `dark-mode.spec.ts`) en desktop-1440 y
  mobile-390.
- `dark-mode.spec.ts`: 6/6 (Home + Article en dark, light intacto) en ambos
  viewports.

## Cumplimiento de reglas

- Toda la paleta dark vive en `globals.css`; **cero hex fuera**. Cero dependencias
  nuevas. Solo pnpm. TypeScript estricto / neostandard limpio. 4 capas
  respetadas (TagPill es `components/ui`, solo clases token).
- Los 16 tokens light del `@theme` quedan **intactos** (solo se añadió el token
  auxiliar `--color-text-on-light`, que no es uno de los 16).

## Bloqueos / limitaciones

- MCP `pencil` no disponibles → paleta dark derivada y documentada (arriba). No
  hubo posibilidad de leer tokens dark del `.pen`.
- Auditoría `axe` no disponible en el repo (sin dependencia) → contraste
  verificado por cálculo manual de ratios WCAG (arriba). La feature 28
  (a11y_and_seo) incorporará la auditoría axe automatizada.

## Estado

Implementación **COMPLETA**, pendiente de review. **NO** marcada `done` por el
implementer.
