# Design ref verificado desde Pencil (leader, MCP pencil) — features 30 y 31

> Extraído por el leader con `mcp__pencil__get_variables` y `batch_get` sobre
> `my-blog.ui.lib.pen` el 2026-06-15. El `implementer` NO tiene acceso a las MCP
> pencil (toolset restringido); ESTA es la fuente verificada que debe usar.
> Valores tal cual los devolvió Pencil (no de memoria).

## 1) Paleta oficial — eje de tema `mode: [light, dark]` (get_variables)

| token | light | dark |
|---|---|---|
| `surface-primary` | `#F3EBE2` | `#1A1714` |
| `surface-card` | `#FBF6EF` | `#231F1B` |
| `surface-secondary` | `#C5BEB6` | `#2C2723` |
| `surface-input` (**token nuevo**) | `#FFFFFF` | `#2C2723` |
| `text-primary` | `#1A1A1A` | `#F2EAE0` |
| `text-secondary` | `#3D3D3D` | `#C7BEB4` |
| `text-muted` | `#6B6B6B` | `#948A80` |
| `accent-primary` | `#D4916E` | `#DDA07C` |
| `accent-secondary` | `#C4CFDE` | `#3E4C5A` |
| `border-subtle` | `#C5BEB6` | `#3A342E` |

Radios y fuentes: sin cambios por tema. **Pencil NO define dark para**
`crayon`, `crayon-shadow`, `text-inverse`, ni las sombras (`shadow-crayon`,
`shadow-featured`) — esos son tokens auxiliares añadidos en el repo: mantener el
tratamiento dark actual del repo para ellos (no son parte de los 10 oficiales).

**Light intacto:** los valores light de arriba son idénticos a los 16 tokens
actuales — NO se tocan.

**Avisos de contraste (re-verificar AA, recalcular a mano):**
- `accent-primary` dark pasa de `#D4916E` a `#DDA07C` → re-derivar el token
  accesible `--color-accent-text` para dark y re-verificar AA de texto/iconos
  accent sobre surface-primary/card, focus ring, y estados activos (TabBar,
  ClapButton).
- `accent-secondary` dark es OSCURO (`#3E4C5A`, azul grisáceo). El Tag Pill usa
  fondo accent-secondary; en light su label es `--color-text-on-light` (oscuro).
  En dark, fondo oscuro ⇒ el label DEBE ser claro. Ajustar la lógica del label
  del pill (`tag-pill.tsx`) para AA en ambos temas.

## 2) Theme Toggle — componente `ViYCa` (reusable)

Es un **switch tipo píldora** (no un icono suelto):
- Frame `ViYCa`: width **62**, height **30**, cornerRadius full, padding **3**,
  fill `#C5BEB6` (= `surface-secondary`/`border-subtle` light), stroke `#C5BEB6` w1.
- **Knob** `LWLVD`: 24×24, cornerRadius full, fill `#FBF6EF` (= `surface-card`),
  sombra outer blur3 `#0000002e` offset (0,1); contiene icono **lucide `sun`**
  14×14 fill `#D4916E` (= `accent-primary`). Knob a la IZQUIERDA = estado light.
- **Track icon** `nhVPD`: lucide **`moon`** 13×13 fill `#6B6B6B` (= `text-muted`)
  opacity 0.55, posición absoluta a la derecha (x40 y8).
- Comportamiento: el knob se desliza izquierda↔derecha; light = knob izq con sol,
  dark = knob der (sobre la luna). Mapear los colores a TOKENS (no hex):
  track=`surface-secondary`/`border-subtle`, knob=`surface-card`, sol=`accent-primary`,
  luna=`text-muted`. Así adapta solo en dark.
- lucide-react ya es dependencia (no añadir nada).

**Ubicación del toggle:**
- Desktop TopNav `wcsxw` → grupo Actions `edRoP` (gap 16), orden:
  Search Pill → **Theme Toggle** → Write Button → Avatar.
- Mobile Nav `PvN67` → grupo MNav Right `huGXB` (gap 14), orden:
  **Theme Toggle** → Search icon → Avatar.
- (TabBar `ggg9M` NO lleva toggle.)

El nav (TopNav/MobileNav/TabBar) ya está tokenizado: fondo `surface-primary`
(TabBar `surface-card`), logo/links `text-primary`/`text-secondary`, Home activo
`accent-primary`, inactivos `text-muted`. Con la paleta dark correcta queda fiel
a los frames dark (Home Dark `ds8BV`); el cambio real es añadir el toggle.

## 3) Skeleton de loading — componente `WF7s1` (Skeleton Post Card, reusable)

Frame vertical, width **360**, gap **14**. Color de TODOS los placeholders:
`#C5BEB680` (= `border-subtle` light @ 50% alpha). Para que adapte en dark, usar
el TOKEN `border-subtle` al 50% (clase `bg-border-subtle/50`), no el hex.

| sub-nodo | forma | tamaño | radius |
|---|---|---|---|
| Sk Cover | rect width fill | height **180** | radius-xl (12) |
| Sk Tag | rect | **64×22** | radius-full |
| Sk Line 1 | rect width fill | height **18** | radius-md (6) |
| Sk Line 2 | rect | width **240**, height **18** | radius-md (6) |
| Sk Meta | row, gap 10, align center | — | — |
| · Sk Avatar | ellipse | **28×28** | full |
| · Sk Name | rect | **120×13** | radius-md (6) |

(El frame System States `R13FeO` también contiene Empty Card y Toasts/Loading
Button, pero eso ya existe en el repo desde la feature 20 — F31 es solo el
skeleton de loading.)
