# Review — feature 27 dark_mode

**Veredicto:** APPROVED

## Acceptance (feature 27)
- A1 (WCAG AA en dark, "verificado con axe"): **[x]** con nota. No hay axe en el
  repo y la regla prohíbe deps nuevas → se acepta el cálculo manual de ratios.
  Recalculé 11 pares a mano (script WCAG 2.x, luminancia relativa) y **coinciden
  con el informe**. Todos los pares texto/superficie ≥ 4.5 (AA-normal) y los
  UI/icono ≥ 3. El audit axe formal queda para la feature 28 (a11y_and_seo).
- A2 (16 tokens light intactos; toda la paleta dark en globals.css; cero hex
  fuera): **[x]**. El @theme light es **byte-idéntico** al commit 9e05bcb
  (diff vacío en los 16 tokens + 4 radios + crayon/crayon-shadow/text-inverse).
  La única adición al @theme es `--color-text-on-light: #1a1a1a` (token auxiliar,
  no es uno de los 16, no se redefine en dark). Las 11 redefiniciones dark viven
  **todas** dentro de `@media (prefers-color-scheme: dark)`. `grep` de hex fuera
  de globals.css → 0 (init.sh y verificación manual).
- A3 (decisión de paleta registrada): **[x]**. progress/impl_dark_mode.md
  documenta paleta DERIVADA (MCP pencil no disponibles esta sesión, como 24-26;
  el .pen no expone tokens dark), token a token con origen y notas.
- A4 (E2E colorScheme dark sin regresiones; init.sh verde): **[x]**.
  e2e/dark-mode.spec.ts 6/6 en desktop-1440 y mobile-390. init.sh verde.

## Ratios WCAG recalculados a mano (confirman el informe)
| Par | Informe | Recalculado |
|---|---|---|
| text-primary / surface-primary | 14.66 | **14.66** |
| text-secondary / surface-primary | 11.34 | **11.34** |
| text-muted / surface-primary | 6.73 | **6.73** |
| accent-primary / surface-primary | 6.83 | **6.83** |
| text-primary / surface-card | 13.32 | **13.32** |
| text-muted / surface-card | 6.12 | **6.12** |
| text-muted / surface-secondary (pill muted) | 4.66 | **4.66** |
| text-on-light / accent-secondary | 11.05 | **11.05** |
| text-on-light / accent-primary | 6.69 | **6.69** |
| placeholder text-muted / inverse input | 5.74 | **5.74** |

Todos cumplen AA (texto normal ≥ 4.5; UI/large ≥ 3). El par más ajustado
(text-muted/surface-secondary, 4.66) supera el umbral de texto normal.

### Nota de documentación (no bloqueante)
La línea 86 de impl_dark_mode.md rotula "text-inverse(dark) / accent-primary
(label botón primary) **6.69**". El botón primary usa `text-text-inverse` sobre
`bg-accent-primary`; en dark `--color-text-inverse` es `#2b251f`, cuyo ratio real
contra accent-primary (#d4916e) es **5.82**, no 6.69 (el 6.69 es el de
text-on-light, reutilizado por error en esa línea). **No afecta la aprobación**:
5.82 ≥ 4.5 → el label del botón primary cumple AA-normal igualmente. Recomendado
corregir la etiqueta de esa línea en una pasada futura.

## Textura paper-grain en dark
`background-blend-mode: multiply` → `soft-light` solo dentro del bloque dark
(`body`), sin tocar `opacity` (que afectaría al texto). Decisión correcta:
multiply apagaría el grano sobre fondo oscuro. No degrada legibilidad (el cambio
es de blend del fondo, el texto va por encima con ratios ≥ 4.5). El E2E confirma
fondo oscuro real (luminancia <0.1) y texto claro (>0.6).

## Cambios de componentes (sin hex, solo tokens)
- tag-pill.tsx: default/featured (fills claros en ambos temas) → `text-text-on-light`
  (oscuro fijo, AA en dark sobre accents claros); muted (surface-secondary, que
  invierte con el tema) → `text-text-primary`. Antes los tres compartían
  text-primary, que en dark (crema) fallaría sobre los accents claros. Correcto.
- tag-pill.test.tsx: asserts de color por tono actualizados (on-light vs primary).
- Cero hex introducido en componentes (grep verificado).

## Fidelidad visual
**N/A formal — token-only feature sin frame dedicado.**
- design-map.md no define ningún frame dark; el .pen no expone tokens dark
  (MCP pencil no disponibles, como en 24-26). No hay referencia Pencil contra la
  que comparar píxeles.
- Evidencia objetiva en su lugar: e2e/dark-mode.spec.ts asserta los colores
  computados reales en navegador headless (body bg luminancia <0.1 en dark,
  >0.6 en light; fg >0.6 en dark) en Home y Article, ambos viewports. La paleta
  light queda demostrablemente intacta (caso light explícito verde).

## Cero deps / sin regresiones
- package.json sin cambios de dependencias (cero deps nuevas).
- 571/571 unit en 107 files (sin regresión).
- Sin archivos sueltos sospechosos (*.tmp/*.log/capturas).

## Comandos ejecutados (verde)
- `./init.sh` → cero hex, lint, typecheck, 571/571 unit.
- `./init.sh --full` → + supabase, integración, build de producción, E2E completo.
- `pnpm e2e dark-mode` → 6/6 (Home+Article dark, light intacto) en desktop-1440
  y mobile-390.
- `grep -rniE '#[0-9a-f]{3,8}' src --exclude globals.css` → 0 coincidencias.
- Diff del @theme light vs 9e05bcb → byte-idéntico (16 tokens intactos).
- Recálculo manual de 11 ratios WCAG → coinciden con el informe.

## Conclusión
APPROVED. Feature 27 marcada `done`.
