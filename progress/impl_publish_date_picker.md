# Impl — feature 45 `publish_date_picker`

> Reporte de la feature 45. Consolida las notas de sesión del **implementer**
> (volcadas en `progress/current.md`), la captura de referencias Pencil hecha por
> el **leader** (las MCP `pencil` no están disponibles dentro de subagentes) y la
> **verificación visual light/dark** exigida por el `acceptance[0]`. El veredicto
> independiente está en `progress/review_publish_date_picker.md` (**APPROVED**).

## Qué se hizo

Sustituir el `<input type="datetime-local" name="publishAt">` de la f41 por un
date picker custom fiel al componente Pencil **Date Picker — Usage** (`a4Ghe2`) y
al calendario reusable **Date Picker** (`ixxBP`), con su variante **Dark**
(`x231nh`).

### Componente nuevo
- `src/components/ui/publish-date-picker.tsx` (client): **Trigger Field** (label
  "PUBLISH DATE" `font-caption` + icono lucide `calendar` accent + valor /
  "Publish now" + `chevron-down`) que abre un **popover** (`role="dialog"`) con:
  - **Cal Header**: Prev/Next (círculos crayon, `chevron-left/right`) + "Mes Año"
    en Playfair (`font-heading`) bold.
  - **Weekday Row**: `S M T W T F S` (`font-caption` muted, domingo primero).
  - **Cal Grid** (`role="grid"` / `row` / `gridcell`): días como `<button>`
    (`aria-pressed`, `aria-label` de fecha legible); today en accent-text;
    selected = círculo crayon accent + número `text-inverse`; blanks `aria-hidden`
    no-focusables.
  - **Cal Divider** (`border-subtle`).
  - **Fila TIME** (extensión fuera del .pen): `input type="time"` sobre
    `surface-input` crayon, default **09:00** local — para NO regresar la hora de
    la f41.
  - **Cal Footer**: "Publish now"/clear (terciario, izquierda) + "Set date"
    (píldora accent crayon, confirma y cierra).
- `src/components/ui/publish-date-picker.test.tsx`: navegación de meses, selección,
  "Set date", control TIME, "Today", "Publish now"/clear, precarga de un value
  programado, Esc devuelve foco al trigger, y un bloque **a11y (axe)** con el
  popover cerrado y abierto.

### Integración
- `src/components/ui/write-editor.tsx`: reemplaza el bloque del `datetime-local`
  en la sidebar "Story settings". El estado `publishAt` sigue **controlado**; la
  ayuda "Publishes now" / "Scheduled for later" se mantiene.
- Tests adaptados (estaba previsto y permitido por la spec): `write-editor.test.tsx`
  y los e2e `scheduled-publish.spec.ts` (interactúa con el calendario, ya no
  `.fill()`), `write.spec.ts`, `post-visibility.spec.ts`, `cover-upload.spec.ts`
  (desambiguación del locator del botón "Publish" con `exact: true`).

## Contrato técnico (intacto)
- Emite `<input type="hidden" name="publishAt" value="YYYY-MM-DDTHH:mm">` en hora
  local (`toLocalValue`); el trigger conserva `aria-label="Publish date"`.
- `src/lib/actions/posts-core.ts` y `posts-core.test.ts` **sin cambios**
  (`resolvePublishAt` decide now/futura/pasada en el server). Verificado por git
  en el review.
- Semántica f41: "Publish now" → `publishAt=''` (publica al instante); fecha
  futura → programado (no visible para anon hasta su fecha); pasada-inválida la
  rechaza el server action con mensaje claro.

## Decisión de dependencia (justificación)
- Se añadió **`vitest-axe`** como **devDependency** (no entra al bundle) para
  cumplir el acceptance literal "sin violaciones axe serias/críticas". Se usa de
  verdad: matcher `toHaveNoViolations` en `vitest.setup.ts` + shim de tipos en
  `src/types/vitest-axe.d.ts`. El reviewer recomienda **mantenerla**.

## Verificación visual (light + dark) — registro requerido por acceptance[0]

Referencias canónicas Pencil exportadas por el leader (ruta ABSOLUTA del `.pen` de
este repo; el editor activo de Pencil era `fitness-app.pen`):
`progress/design-refs/a4Ghe2.png` (Usage light), `ixxBP.png` (calendario light),
`x231nh.png` (Date Picker — Dark). Screenshots de la implementación:
`progress/design-refs/impl-f45-{desktop,mobile,popover}-{light,dark}.png`.

| Comparación | Resultado |
|---|---|
| `impl-f45-popover-light.png` vs `ixxBP.png` | ✅ header Playfair, nav crayon, weekday muted, today accent, selected círculo crayon + inverse, divider, footer |
| `impl-f45-popover-dark.png` vs `x231nh.png` | ✅ todo tematiza por token (surface-card oscuro, crayon cálido, accent terracota, texto claro) |
| `impl-f45-desktop-light.png` / `-dark.png` vs `a4Ghe2.png` | ✅ label + trigger píldora + popover en la sidebar |
| `impl-f45-mobile-light.png` / `-dark.png` | ✅ editor a 390px coherente (el picker vive en la sidebar, igual que f40/f41) |

Extensiones aprobadas por el leader (no son desviaciones): fila **TIME** y control
**"Publish now"/clear**. Desviación menor aceptada: los nav Prev/Next reusan
`CrayonFieldOutline` estirado a 30×30 (lee cuadrado muy redondeado en vez de
círculo limpio) — mejora opcional registrada como follow-up.

## Resultado de verificación (reviewer, independiente)
- `./init.sh` → VERDE (128 test files, **742 unit**, lint + typecheck OK, cero hex).
- `./init.sh --full` → int VERDE, build VERDE, e2e **111 passed / 30 skipped / 1
  failed**. El único fallo es el flaky preexistente y ajeno `a11y-seo.spec.ts:21`
  (foco/timing del transition-router-provider en `/authors`, deuda de la f28),
  reproducido como genuinamente flaky (no roto siempre) y dictaminado NO
  bloqueante. Todos los specs de la f45 en verde.

## Follow-ups (no bloquean el cierre)
1. Estabilizar `e2e/a11y-seo.spec.ts:21` (esperar el rAF/foco con `expect.poll` /
   `waitForFunction`) — deuda de la f28, no de la f45.
2. Nav Prev/Next del calendario: usar el path circular de `CrayonCircle` como
   outline para que el trazo lea como círculo limpio.
3. Grid del calendario: navegación por flechas (roving-tabindex) para el patrón
   APG estricto (hoy es navegable por Tab y axe-limpio, cumple el acceptance).
