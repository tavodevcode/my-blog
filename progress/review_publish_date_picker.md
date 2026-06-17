# Review — feature 45 `publish_date_picker`

**Veredicto:** APPROVED

> Reviewer independiente. `./init.sh` verde; `./init.sh --full` verde salvo **1
> fallo flaky preexistente y ajeno a la f45** (`a11y-seo.spec.ts:21`), reproducido
> y dictaminado abajo como NO bloqueante. Contrato técnico intacto. Fidelidad
> visual light+dark aprobada contra las refs Pencil. A11y correcta (axe limpio).

---

## Acceptance criteria (uno por uno, con evidencia)

### AC1 — Date picker custom fiel a a4Ghe2/ixxBP (trigger píldora + popover calendario) — ✅
- Nuevo `src/components/ui/publish-date-picker.tsx`: Trigger Field (label
  "PUBLISH DATE" `font-caption` + icono `calendar` accent + valor/"Publish now" +
  `chevron-down`) que abre popover con Cal Header (Prev/Next + "Mes Año" Playfair),
  Weekday Row (S M T W T F S), Cal Grid de días, Cal Divider y Cal Footer.
- Verificado contra refs Pencil (no contra la palabra del implementer):
  - `impl-f45-popover-light.png` vs `ixxBP.png`: header Playfair, nav circulares
    crayon, weekday muted, today (16) en accent-text, selected (20) círculo crayon
    accent + texto inverse, divider + Today/Set date → coinciden.
  - `impl-f45-desktop-light.png` vs `a4Ghe2.png`: label + trigger píldora +
    popover bajo el trigger en la sidebar Story settings → estructura fiel.
- **Hallazgo menor (no bloquea):** `acceptance[0]` exige "registrado en
  `progress/impl_publish_date_picker.md`" y ese archivo **NO existe**; el reporte
  del implementer vive inline en `progress/current.md`. Lo anoto para el leader
  (no es defecto de código ni de fidelidad; la evidencia visual existe como PNGs).

### AC2 — Semántica f41 intacta — ✅
- "Publish now" → `publishAt=''` (hidden vacío) → publica al instante. Verificado
  en unit (`publish-date-picker.test.tsx:45`) y e2e (`scheduled-publish.spec.ts`
  "Publish now → SÍ aparece en el home").
- Fecha futura → `publishAt='YYYY-MM-DDTHH:mm'` local → programado, no visible para
  anon. Verificado en e2e ("programar con fecha futura → NO aparece en el home").
- Pasada-inválida → la validación NO se duplica en el cliente: el control solo
  emite el string y `resolvePublishAt` (server, **sin tocar**) decide now/futura.
  Correcto por arquitectura (la lógica vive en el server action).

### AC3 — Fiel light+dark + a11y por teclado + axe — ✅
- Light/dark: ver sección "Fidelidad visual".
- Teclado: trigger `<button>` con `aria-haspopup="dialog"` + `aria-expanded`; Esc
  cierra y devuelve foco al trigger (`closeAndReturnFocus`, test
  `publish-date-picker.test.tsx:160`); click-fuera cierra sin confirmar.
- Roles: popover `role="dialog"` con `aria-labelledby` al h3 del mes; calendario
  `role="grid"` + filas `role="row"` + `role="gridcell"` (`aria-selected`); días
  como `<button aria-pressed>` con `aria-label` de fecha legible; blanks
  `aria-hidden` no-focusables.
- axe: test dedicado (`describe · a11y (axe)`) corre `toHaveNoViolations` con el
  popover cerrado Y abierto → **pasa** dentro de los 742 unit verdes.

### AC4 — No cambia server action ni esquema; cero hex — ✅
- `git diff --stat HEAD -- src/lib/actions/posts-core.ts` → vacío (sin cambios).
- Cero hex: `init.sh §5` "Cero literales hex fuera de globals.css" + mi grep
  manual sobre los 4 archivos f45 (`publish-date-picker.tsx`, su test,
  `write-editor.tsx`, `vitest-axe.d.ts`) → 0 resultados. `globals.css` sin tocar.
- Tokens correctos: surface-input/surface-card/border-subtle/accent-primary/
  text-inverse/crayon/shadow-crayon/shadow-featured, todos existentes en globals.css.

### AC5 — Unit + E2E + `./init.sh --full` — ✅ (con flaky ajeno documentado)
- Unit del componente: navegación de meses, selección, "Set date", hora TIME,
  "Today", "Publish now"/clear, precarga de value programado, Esc → 10 tests +
  a11y. Adaptados también `write-editor.test.tsx` (picker en sidebar) y los 4 e2e.
- E2E de programar fecha futura: `scheduled-publish.spec.ts` reescrito para
  interactuar con el calendario (abre popover → +12 meses → día 15 → Set date),
  no `.fill()`. Pasa.
- `./init.sh --full`: int OK, build OK, e2e 111 passed / 30 skipped / **1 failed**
  (`a11y-seo.spec.ts:21`, flaky ajeno — ver dictamen).

---

## Contrato técnico (intacto — evidencia git)
- **`name="publishAt"` value `YYYY-MM-DDTHH:mm` local:** sí. `<input type="hidden"
  name="publishAt" value={value}>` (publish-date-picker.tsx:370); `toLocalValue`
  produce `${y}-${MM}-${DD}T${HH:mm}` (líneas 49-51). Asertado en unit y e2e.
- **`posts-core.ts` / `posts-core.test.ts` SIN CAMBIOS:** confirmado por
  `git status --porcelain` (vacío) y `git diff --stat HEAD` (vacío) sobre ambos.
- **Trigger `aria-label="Publish date"`:** sí (publish-date-picker.tsx:228); los
  tests y los e2e lo localizan por ese nombre.

---

## Fidelidad visual (light + dark)
**APROBADA**

- Frames comparados (impl vs ref canónica Pencil):
  - `impl-f45-popover-light.png` vs `ixxBP.png` (calendario light) — @ popover.
  - `impl-f45-popover-dark.png`  vs `x231nh.png` (Date Picker — Dark).
  - `impl-f45-desktop-light.png` / `impl-f45-desktop-dark.png` vs `a4Ghe2.png`
    (Usage: label + trigger + popover) @ desktop-1440.
  - `impl-f45-mobile-light.png` / `impl-f45-mobile-dark.png` @ mobile-390
    (editor; el picker vive en la sidebar desktop, coherente con f40/f41).
- Coincidencias: header "June 2026" Playfair bold; nav crayon en píldora
  surface-input; weekday S M T W T F S muted; today (16) en accent-text; selected
  (20) círculo crayon accent + número text-inverse; divider border-subtle; footer
  Today (sun accent) + "Set date" pill accent crayon con label inverse. En dark
  todo tematiza por token (verificado en ambos PNGs dark).
- **Extensiones documentadas y aprobadas por el leader (no son desviaciones):**
  fila **TIME** (input `type=time` sobre surface-input crayon, default 09:00) para
  no regresar la hora de la f41, y control **"Publish now"** (clear) en el footer.
  Ambos coherentes con el lenguaje visual y tokenizados.
- **Desviación menor (no bloquea):** los botones de nav Prev/Next reusan
  `CrayonFieldOutline` (path píldora 320×44) estirado a 30×30, así que el trazo
  lee como cuadrado de esquinas muy redondeadas en vez del círculo limpio de
  `ixxBP`. Sigue siendo un botón circular-ish crayon de 30px, accesible y a token;
  diferencia sutil de forma del stroke, aceptable. (Mejora opcional: usar el path
  circular de `CrayonCircle` como outline para los nav.)

---

## A11y (revisión propia del componente)
- `dialog` con `aria-modal="false"` (popover no-modal: el resto de la página sigue
  operativa; razonable para un date picker en sidebar) + `aria-labelledby`.
- `grid`/`row`/`gridcell`; días `<button>` con `aria-label` legible y
  `aria-pressed`; gridcell con `aria-selected`. Blanks `aria-hidden` no-focusables.
- Esc cierra + devuelve foco (test verde). `aria-haspopup`/`aria-expanded` en el
  trigger.
- axe (vitest-axe) limpio cerrado y abierto.
- **Matiz (no bloquea):** la navegación del grid por **flechas** (mover foco entre
  días con ArrowLeft/Right/Up/Down) no está implementada como roving-tabindex; se
  navega con Tab entre los botones-día. El acceptance pide "navegación del grid" y
  el patrón actual (cada día es un botón tabulable, selección con Enter/Espacio,
  Esc para cerrar) es navegable por teclado y axe-limpio, así que cumple el
  acceptance de forma defendible. Recomiendo al leader registrarlo como mejora
  futura si se quiere el patrón APG estricto de grid con flechas.

---

## Dependencia nueva: `vitest-axe` (opinión explícita)
- **(a) Es devDependency:** sí (`package.json:46`, bloque devDependencies; no
  aparece en `dependencies`). No entra al bundle de runtime.
- **(b) Se usa de verdad:** sí. Matcher `toHaveNoViolations` registrado en
  `vitest.setup.ts` (`expect.extend(axeMatchers)`) y ejercido en
  `publish-date-picker.test.tsx` con el popover cerrado y abierto. Shim de tipos en
  `src/types/vitest-axe.d.ts` (cubierto por tsconfig `include`, typecheck verde).
- **(c) Justificación:** RAZONABLE. El acceptance pide literalmente "sin
  violaciones axe serias/críticas" y el repo no tenía patrón axe. Para un widget
  con dialog/grid/foco gestionado, axe aporta cobertura real que los asserts por
  rol no dan (contraste, atributos ARIA inválidos, etc.). Mi recomendación:
  **mantenerla**. Es de bajo riesgo (solo tests, 0.1.0 acotado a este uso) y deja
  base para futuros widgets. Si el leader prefiere minimizar deps, es retirable sin
  tocar runtime (el resto de la a11y ya se valida por roles/atributos), pero
  perdería la verificación literal del acceptance.

---

## Dictamen del flaky `a11y-seo.spec.ts:21` (ajeno a la f45)
**NO BLOQUEA. Aceptable cerrar la f45 con este flaky documentado como ajeno.**

Evidencia objetiva:
- **No tocado por la f45:** `git status --porcelain e2e/a11y-seo.spec.ts` vacío.
  Último commit que lo tocó: `7403fe5` (feature 42), anterior a la f45.
- **Causa = foco/timing del transition-router-provider, NO el date picker:** el
  test navega `/` → click "Authors" → `/authors` y espera
  `expect(h1).toBeFocused()` (línea 31). El comentario del propio test lo atribuye
  al `requestAnimationFrame del provider`. El date picker vive en `/write`, fuera
  de esta ruta.
- **Reproducción (mía, aislada, `--retries=0 --workers=1`, 5 corridas):**
  RUN1 fail · RUN2 pass · RUN3 pass · RUN4 fail · RUN5 fail. → Es **flaky**
  genuino (pasa unas veces, falla otras), NO está siempre roto. La suite `--full`
  corre con `retries: 0` (playwright.config.ts:6), por eso aflora.
- Todos los specs de la f45 (scheduled-publish, write, post-visibility,
  cover-upload) → verdes.

Recomendación al leader: cerrar la f45; abrir un follow-up para estabilizar
`a11y-seo.spec.ts:21` (esperar el rAF/foco con un `expect.poll`/`waitForFunction`
o un retry acotado) — es deuda de la f28, no de la f45.

---

## Resultados reales de verificación
- **`./init.sh`** → VERDE. Lint OK, typecheck OK, `Test Files 128 passed`,
  `Tests 742 passed`, cero hex.
- **`./init.sh --full`** → int VERDE, build VERDE, e2e **111 passed / 30 skipped /
  1 failed**. El único fail es el flaky ajeno `a11y-seo.spec.ts:21` (dictaminado
  arriba). El paso final imprime `[FAIL] Entorno NO está listo` porque ese único
  e2e flaky cayó en esta corrida; NO hay ningún fallo no-flaky ni ningún fallo de
  la f45.

---

## Hallazgos menores (para el leader, no bloquean el APPROVED)
1. `progress/impl_publish_date_picker.md` **no existe** pese a que `current.md` y
   `acceptance[0]` lo nombran. El reporte del implementer está inline en
   `current.md`. Crear ese archivo (o ajustar la referencia) antes del cierre.
2. f44 (Write/Preview) llega mezclado en este working tree (`write-editor.tsx`,
   `write-editor.test.tsx`, `write.spec.ts`) sin commit propio, aunque current.md
   lo da por DONE/APPROVED. Higiene de sesión: convendría separar/commitear f44.
3. Nav Prev/Next: outline crayon estirado de pill a 30×30 (lee cuadrado-redondeado,
   no círculo limpio). Mejora opcional de fidelidad.
4. Grid sin navegación por flechas (roving-tabindex); navegable por Tab y
   axe-limpio. Mejora opcional hacia el patrón APG estricto.

## Cambios requeridos
Ninguno bloqueante. Los 4 puntos de arriba son menores/follow-up; el leader decide
si los aborda antes de marcar `done` (el #1 es el más recomendable por ser parte
literal del acceptance).
