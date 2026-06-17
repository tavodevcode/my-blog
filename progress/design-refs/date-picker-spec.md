# Spec de diseño — Date Picker (feature 45 `publish_date_picker`)

> Extraído por el leader del `.pen` vía MCP `pencil` (ruta absoluta) el 2026-06-16.
> Referencia visual exportada: `progress/design-refs/a4Ghe2.png` (Date Picker — Usage, light).
> **Todos los hex de abajo están traducidos a TOKENS**: en el código va el token,
> NUNCA el hex (regla: cero literales hex fuera de `globals.css`). El `.pen` los
> guarda resueltos, pero cada uno corresponde a un token del design system.

## Mapa hex → token (del .pen a tu código)

| Hex en el .pen | Token a usar | Uso |
|---|---|---|
| `#6B6B6B` | `text-muted` | labels, chevron, weekday |
| `#1A1A1A` | `text-primary` | número de día, valor del trigger, título de mes |
| `#3D3D3D` | `text-secondary` | iconos de nav, "Today" |
| `#D4916E` | `accent-primary` | icono calendar, día seleccionado/today, "Set date" |
| `#FFFFFF` (fill trigger/círculos) | `surface-input` | fondo del trigger y de los botones nav |
| `#FFFFFF` (texto sobre accent) | `text-inverse` | "Set date", número del día seleccionado |
| `#FBF6EF` | `surface-card` | fondo del popover |
| `#C5BEB6` | `border-subtle` | divisor del calendario |
| `#F3EBE2` | `surface-primary` | fondo del wrapper Usage (no aplica en el editor) |
| `#5B4636` | crayon stroke (token `--color-crayon`) | borde dibujado a mano (trigger, círculos nav, día sel, "Set date") |
| `#5B463652` | crayon shadow (token `--color-crayon-shadow`) | sombra de píldoras crayon |
| `images/paper-grain.png` | textura paper-grain (multiply) | igual que cards/botones del repo |

Radios: `9999`=`radius-full`, `12`=`radius-xl`, `8`=`radius-lg`, `6`=`radius-md`.
Fuentes: `Geist`=`font-caption`, `Playfair Display`=`font-heading`, `Inter`=`font-body`.
Reusa el sistema **crayon** ya existente en el repo (efecto de botones/campos, p. ej. `.crayon-field` de la f35 y el crayon de Button) en vez de reinventar trazos.

---

## 1. Trigger Field (control cerrado) — nodo `nA3FM` + label `z7sOo9`

Es lo que se ve en la sidebar del editor cuando el popover está cerrado.

- **Field Label** (`z7sOo9`): texto "PUBLISH DATE", `font-caption` 12, `text-muted`,
  weight 500, `letterSpacing: 1` (mayúsculas). Va ENCIMA del trigger.
- **Trigger** (`nA3FM`): frame horizontal, `radius-full`, fill `surface-input`,
  height 46, padding `[0,18]` (0 vertical · 18 horizontal), gap 10,
  `alignItems: center`. Borde **crayon** (el .pen lo dibuja como path `Trigger
  Outline`, stroke crayon 1.3) — usa el mismo recurso crayon del repo. Ancho:
  `fill_container` de la columna sidebar (no fijes 320 a pelo).
  - **Trigger Icon** (`KWB6z`): lucide `calendar`, `accent-primary`, 16.
  - **Trigger Value** (`VFjCO`): `font-body` 14, `text-primary`, crece
    (`fill_container`). Contenido: la fecha legible (p. ej. "June 16, 2026")
    cuando hay fecha programada, o **"Publish now"** cuando no la hay.
  - **Trigger Chevron** (`QRKkk`): lucide `chevron-down`, `text-muted`, 16.
- Es un **`<button type="button">`** que abre/cierra el popover (`aria-haspopup`,
  `aria-expanded`).

## 2. Popover calendario — componente reusable `ixxBP` "Date Picker"

Frame vertical, **width 320**, padding 20, gap 14, `radius-xl`, fill
`surface-card` + textura paper-grain (multiply), borde **crayon** 1.5, sombra
suave doble (la del repo `--shadow-featured`: outer blur 4 muy tenue + outer
blur 32 tenue). En **dark** todo tematiza por token (surface-card, etc.).

### 2.1 Cal Header (`lBwdT`) — `space_between`, `alignItems center`
- **Prev** (`PDfAE`): círculo 30×30 `radius-full`, fill `surface-input`, borde
  crayon 1.2, icono lucide `chevron-left` `text-secondary` 16. `<button aria-label="Previous month">`.
- **Month Title** (`z0Bd6b`): "June 2026", `font-heading` (Playfair) 19,
  `text-primary`, weight 700. (Formato `MMMM yyyy`.)
- **Next** (`jVMZi`): igual que Prev con `chevron-right`. `<button aria-label="Next month">`.

### 2.2 Weekday Row (`Z9BEHO`) — horizontal, gap 2
7 celdas `fill_container`, height 24, centradas. Label `font-caption` 11,
`text-muted`, weight 600, `letterSpacing: 0.5`. Orden **domingo primero**:
`S M T W T F S`.

### 2.3 Cal Grid (`C9NR7t`) — vertical, gap 2 (filas de semana)
Cada semana: frame horizontal gap 2, 7 celdas `fill_container`. Celda de día:
frame height 38, centrada.
- **Día normal**: `Day Num` `font-body` 14, `text-primary`. `<button>`.
- **Blank** (relleno antes del 1 y después del último): frame height 38 vacío
  (no es botón, no recibe foco).
- **Today** (cuando today ≠ seleccionado): `Day Num` `accent-primary`, weight
  600, sin círculo.
- **Selected** (`UgaRR`/`ABslQ`): círculo 36×36 detrás del número
  (`layoutPosition: absolute`, centrado), fill `accent-primary`, borde crayon
  1.4, sombra crayon (offset 1,2). `Day Num` `text-inverse`, weight 700.
  `aria-selected`.

### 2.4 Cal Divider (`KN1y8`)
Rectángulo height 1, `border-subtle`, `fill_container`.

### 2.5 Cal Footer (`FgsvR`) — `space_between`, `alignItems center`
- **Today Btn** (`l9xcr`): horizontal gap 6, padding `[8,4]`. Icono lucide `sun`
  `accent-primary` 14 + label "Today" `font-caption` 13, `text-secondary`,
  weight 500. `<button>` → navega/selecciona hoy.
- **Set Date Btn** (`sDOTk`): píldora `accent-primary`, **crayon** (borde crayon
  2 + sombra crayon offset 2,3), padding `[9,20]`, `radius-full`. Label "Set
  date" `font-body` 14, `text-inverse`, weight 600. `<button>` → confirma la
  selección, escribe `publishAt` y cierra el popover.

---

## 3. Decisiones de producto del leader (documéntalas también en tu impl_*.md)

### 3.1 HORA (el componente Pencil es solo-DÍA)
La f41 acepta fecha **y hora** (`publishAt` = `YYYY-MM-DDTHH:mm`). El componente
del .pen no tiene selector de hora. **Para NO regresar funcionalidad**, añade una
fila de **hora compacta** dentro del popover, entre el `Cal Divider` y el `Cal
Footer`: label "TIME" (`font-caption` 12, `text-muted`, uppercase) + un control
de hora estilizado con tokens (un `<input type="time">` sobre `surface-input`
`radius-full`/`radius-lg`, o dos selects hh:mm). Es una **extensión fuera del
.pen** (igual criterio que el UserMenu de la f37) — déjalo coherente con el
lenguaje visual y regístralo. Default si el usuario elige día sin tocar la hora:
**09:00 local** (previsible). `resolvePublishAt` ya maneja hoy+hora-pasada→now y
futura→programado, no repliques esa validación.

### 3.2 Semántica "Publish now" vs programado
- Estado por defecto (sin programar): trigger muestra **"Publish now"**, el campo
  `publishAt` va **vacío** (`''`). Texto de ayuda bajo el control: "Publishes now".
- Tras elegir día (+hora) y pulsar **Set date**: trigger muestra la fecha
  legible, `publishAt` = `YYYY-MM-DDTHH:mm` local, ayuda "Scheduled for later".
- Provee una acción para **volver a "Publish now"** (limpiar): un control terciario
  "Publish now"/"Clear" en el popover (p. ej. a la izquierda del footer, junto a
  "Today"), que pone `publishAt=''`. Documenta dónde lo ubicas.

### 3.3 Contrato técnico que NO puedes romper (de `progress/explore_editor.md §4.b`)
- El control debe seguir produciendo un campo del form con **`name="publishAt"`**
  y value **`YYYY-MM-DDTHH:mm` en hora local** (lo consume `resolvePublishAt` con
  `new Date(raw)` en `src/lib/actions/posts-core.ts:38`). Si el valor lo lleva un
  `<input type="hidden" name="publishAt">`, perfecto — pero entonces los tests que
  hacían `.fill()`/`getByLabelText('Publish date')` ya NO sirven.
- Mantén el estado `publishAt` **controlado** en `write-editor.tsx` (hoy en :125)
  y la ayuda "Publishes now"/"Scheduled for later".
- **Tests a adaptar** (está previsto y permitido): `src/components/ui/write-editor.test.tsx`
  (`:121-162`) y `e2e/scheduled-publish.spec.ts` (`:47`) deben pasar a interactuar
  con el calendario (abrir popover → navegar mes → click día → Set date) en vez de
  `.fill()` sobre un `datetime-local`. **NO** cambies `src/lib/actions/posts-core.test.ts`
  (su contrato del string `publishAt` no cambia). Mantén un `aria-label` claro en el
  trigger ("Publish date") para localizarlo.

### 3.4 Accesibilidad (acceptance)
Teclado: abrir/cerrar el popover, **Esc** cierra y devuelve foco al trigger,
navegación del grid con flechas, Enter/Espacio selecciona. Roles: `dialog` para
el popover, `grid`/`gridcell` para el calendario (o un patrón equivalente probado).
Foco gestionado (al abrir, foco al día seleccionado/hoy). Sin violaciones axe
serias/críticas, en light y dark.

---

## 4. Dónde se integra
Reemplaza el bloque `src/components/ui/write-editor.tsx:301-317` (el actual
`<input type="datetime-local" name="publishAt" aria-label="Publish date">`). El
resto del form, los demás `name`, y las server actions **no cambian**. Crea el
componente nuevo en `src/components/ui/` (p. ej. `publish-date-picker.tsx`) con su
test al lado.
