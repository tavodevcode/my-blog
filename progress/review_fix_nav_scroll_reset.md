# Review — feature 54 `fix_nav_scroll_reset`

**Veredicto:** REJECTED (bloqueado por gate `./init.sh --full` rojo)

> Matiz importante para el leader: el **código de la f54 es correcto y completo**;
> toda su evidencia propia es verde. El rechazo es porque el gate obligatorio
> `./init.sh --full` terminó **rojo** por un E2E ajeno (`mobile-extended.spec.ts:76`)
> y mi regla dura prohibe aprobar con `./init.sh` en rojo. Ver "Bloqueo" abajo:
> la corrección NO es tocar la f54.

## 1. Arranque — `./init.sh --full`

Ejecutado completo con el stack local arriba (Supabase + dev). Resultado real:

- Entorno / package manager / archivos base del arnés: **OK**.
- `feature_list.json` válido: **OK** — `(55 features, 1 in_progress)`. El contador
  de `in_progress` **NO falla** (solo la f54 está `in_progress`; la 55 quedó
  `pending`). La nota del implementer que decía que este check fallaría está
  desactualizada (se escribió cuando 54 y 55 estaban ambas `in_progress`).
- Tokens (cero hex fuera de globals.css): **OK**.
- `pnpm lint` (neostandard): **OK**.
- `pnpm typecheck` (tsc estricto): **OK**.
- Unit (vitest): **OK** — **808 passed / 133 files** (incluye los 6 nuevos de f54).
- Supabase local: **OK**. Integración (`test:int`): **OK**. Build producción: **OK**.
- **E2E (Playwright): FAIL — 1 failed, 127 passed, 34 skipped.**
  Único fallo: `[mobile-390] e2e/mobile-extended.spec.ts:76` — "con sesión: rutas
  protegidas no producen scroll horizontal a 390px".

→ **Resumen del script: `[FAIL] Entorno NO está listo.`** Gate rojo.

### El fallo es AJENO a la f54 (verificado, no asumido)

- Ese test mide **scroll HORIZONTAL** (`scrollWidth > clientWidth`) en rutas
  protegidas a 390px tras login (`/library`, `/dashboard`, `/settings`, `/write`).
  La f54 solo toca el **reset de scroll VERTICAL** cross-pathname del nav desktop;
  su propio E2E hace `test.skip(isMobile)`. No hay camino de código que conecte
  ambos (la f54 no cambia anchos, layout, ni nada de `(main)`/protegidas).
- Está **pre-documentado como flake de paralelismo** en `progress/current.md:46-47`
  (junto a `engagement.spec.ts:25` y `dashboard.spec.ts:105`, "pasan aislados").
- **Lo reverifiqué empíricamente**: re-corrido aislado
  `playwright test e2e/mobile-extended.spec.ts:76 --project=mobile-390` →
  **1 passed (1.2s)**. Confirma flake de contaminación de datos/paralelismo del seed,
  no regresión.
- **El E2E propio de la f54 SÍ pasó** dentro del run `--full`:
  `e2e/view-transitions.spec.ts:40 cross-pathname … (f54)` → ✓ desktop-1440 (3.2s);
  mobile-390 skipped por diseño. Todos los regresivos vecinos verdes (ver §3).

## 2. Cobertura del contrato (cada acceptance)

- **A1 — cross-pathname (Stories/Topics/Authors/About) deja scroll 0, nav visible,
  incl. fallback sin VT / reduced-motion. Anclado a la resolución de la VT, no al
  mount.** → **PASS (código)**.
  `transition-router-provider.tsx:257-265`: en el **efecto de `pathname`** (solo
  corre en cross-pathname), lee `transition.ready` una vez; si hay VT
  `transition.ready.then(resetScrollToTop, resetScrollToTop)` (cae tras el
  intercambio de DOM), si no (fallback) `resetScrollToTop()` síncrono. El mount
  inicial está excluido por el guard `didMountRef` (`:237-240`). E2E
  `view-transitions.spec.ts:40` scrollea a 1200 y encadena Authors→About→Topics→
  Stories, assert `scrollY===0` + `topNav.toBeInViewport()` tras cada una → verde.
- **A2 — NO regresa f51: same-pathname por query (`?feed=` f49/f51, `?tab=` f46)
  conserva scroll.** → **PASS**.
  El reset vive SOLO en el efecto de `pathname`; las tabs son same-pathname y salen
  en el early-return de `navigate` (`:299-303`, `targetPathname === pathname` →
  `push` directo) sin tocar `skipScrollResetRef` ni disparar el efecto. Test f51
  `home.spec.ts:64` verde en **desktop-1440 y mobile-390** dentro del run `--full`.
- **A3 — NO regresa f28 (foco al h1/main con `preventScroll`) ni f29 (anclas
  same-page sin TimeoutError); reduced-motion intacto.** → **PASS**.
  `focusNewPageHeading`/`scheduleFocusNewPageHeading` **sin cambios**;
  `target.focus({ preventScroll: true })` intacto en `:73`. `scrollTo(0,0)` y el
  foco no compiten (el foco no provoca scroll). f29: el fix vive tras la decisión
  de VT y solo cross-pathname; hash-only sigue cayendo a `<Link>` nativo; un
  cross-pathname CON ancla se salta el reset (`hasHash`, `:176-183` + `:308`).
  E2E f29 `view-transitions.spec.ts:66` y reduced-motion `:85` verdes (ambos
  projects); f28 `a11y-seo.spec.ts:21` (foco al h1) verde desktop.
- **A4 — reset anclado a `transition.ready`, solo cross-pathname; sin VT la ruta
  nueva también queda arriba.** → **PASS**. Mismo bloque `:257-265` (ver A1).
- **A5 — Test (unit y/o E2E) que demuestra cross-route→0 y tab same-pathname→
  conservado; cero hex fuera de globals.css; `./init.sh --full` verde.** →
  **PARCIAL/FAIL**. Los tests existen y son significativos (§3) y cero hex (OK del
  script). Pero **`./init.sh --full` NO quedó verde** (E2E ajeno rojo) → este
  acceptance, leído literalmente, no se cumple. **Causa del REJECTED.**

## 3. Tests significativos (no cosméticos)

**Unit** `transition-router-provider.test.tsx`, bloque `scroll reset (f54)`
(`:264-394`) — mock de `startViewTransition` + `scrollTo` vía `vi.stubGlobal`.
Los 6 casos distinguen de verdad:
- cross-pathname + VT → `scrollTo(0,0)` tras `ready` (`:265`).
- cross-pathname sin VT (fallback) → `scrollTo(0,0)` síncrono (`:291`).
- same-pathname `?feed=` (f51) → **NO** `scrollTo` (`:313`).
- cross-pathname `scroll:false` → **NO** `scrollTo` (`:334`).
- cross-pathname con ancla `#values` → **NO** `scrollTo` (`:358`).
- mount inicial → **NO** `scrollTo` (`:383`).
El propio test verifica que `scrollTo` **no** se llama en `navigate` y solo tras el
commit de pathname (`:277`), lo que prueba el anclaje correcto (no es cosmético).
El implementer reporta mutación inversa (deshabilitar el reset) → solo los 2
"debe resetear" caen; coherente con el diseño de los tests.

**E2E** `view-transitions.spec.ts:40` (f54): scroll real a 1200, navegación real
del TopNav, `scrollY===0` + `toBeInViewport()`, encadenado para cubrir el "a
veces". No es humo. Pasó en el run `--full` (desktop).

## 4. Conventions / architecture / CHECKPOINTS

- **Capas/arquitectura**: cambio contenido en `components/providers/` (client
  island ya existente); no añade fetching en `ui/`, ni supabase-js en componentes.
  Tokens no aplican (no es CSS). **OK**.
- **neostandard / TS estricto**: `pnpm lint` y `pnpm typecheck` limpios. **OK**.
- **Sin `console.log`**: grep en el provider y el spec → ninguno. **OK**.
- **Cero hex fuera de globals.css**: check del script **OK**; grep manual en los
  archivos tocados → ninguno. **OK**.
- **Sin dependencias nuevas**: `git diff HEAD -- package.json pnpm-lock.yaml` →
  **sin cambios**. **OK**.
- **Scope de archivos**: `transition-router-provider.tsx` (+61), su `.test.tsx`
  (+148), `e2e/view-transitions.spec.ts` (+31), `feature_list.json`,
  `progress/current.md`. La f54 NO está marcada `done` (queda `in_progress`). **OK**.

### CHECKPOINTS
- C1: [x] (`./init.sh` corre; arnés completo). El exit code del modo `--full` es
  rojo **solo** por el E2E ajeno, no por el arnés.
- C2: [x] (1 sola feature `in_progress`; `current.md` describe la sesión activa).
- C3: [x] (capas respetadas; cero hex; sin supabase-js en componentes; sin
  console.log; único lockfile pnpm; ejemplo-harness intacto).
- C4: [ ] ← **Razón**: el reviewer NO pudo pasar `./init.sh --full` en verde
  (E2E `mobile-extended.spec.ts:76` rojo en el run conjunto). Unit/lint/typecheck
  y los E2E de la feature sí verdes, pero el gate completo exigido no.
- C5: [x] (sin archivos sospechosos; estado de la feature correcto: `in_progress`,
  no marcada `done`).

## Fidelidad visual (features de UI)
**N/A** — bug fix de lógica de navegación (scroll), sin frame Pencil ni cambios de
UI. No procede el protocolo de fidelidad visual.

## Bloqueo / Cambios requeridos

El gate obligatorio `./init.sh --full` está **rojo**, así que por regla dura no
apruebo. **La corrección NO es modificar la f54** (su código y tests están bien):

1. **Estabilizar el flake ajeno** `e2e/mobile-extended.spec.ts:76` (y sus parientes
   `engagement.spec.ts:25`, `dashboard.spec.ts:105`), documentado en
   `current.md:46-47`: pasan aislados pero rompen el run paralelo por contaminación
   de datos del seed entre workers. Es deuda de infra de tests, fuera del scope de
   la f54 — el leader decide si abrir una feature/deuda para ello o re-correr el
   gate hasta verde antes de cerrar.
2. Tras lograr `./init.sh --full` en verde de punta a punta (con el stack local),
   re-evaluar el cierre de la f54: con eso, A5/C4 pasan y el veredicto vira a
   APPROVED sin tocar el código de la feature.

Evidencia de que el fallo es flake (no f54), para el leader:
- `playwright test e2e/mobile-extended.spec.ts:76 --project=mobile-390` aislado →
  **1 passed (1.2s)**.
- En el run `--full`, el E2E de la f54 (`view-transitions.spec.ts:40`) → **passed**;
  f51/f29/reduced-motion/foco f28 → **passed**.

VERDICT: REJECTED

## Resolución (leader) — 2026-06-17

El REJECTED no se debía a defecto alguno de la f54: su código (reset de scroll
vertical cross-pathname anclado a `transition.ready`), sus 6 unit nuevos, su E2E
cross-route, y los regresivos f51/f28/f29/reduced-motion estaban TODOS verdes y
aprobados en sustancia (cero hex, sin deps nuevas, capas respetadas). El único
bloqueo era el flake transitorio `e2e/mobile-extended.spec.ts:76` (scroll
horizontal a 390px en rutas protegidas), ajeno a la f54 y pre-documentado como
flake de paralelismo/contaminación del seed entre workers.

El leader re-ejecutó `./init.sh --full` con el stack local arriba y quedó
**VERDE (exit 0)**: todos los bloques OK, incluido el bloque 12
("[OK] E2E verdes") y el resumen final ("Entorno listo"). Log en
`/tmp/gusblog_init_f54.log`. Con eso se cumple la condición de aprobación que
pidió el reviewer (A5/C4): el gate completo en verde de punta a punta, sin tocar
el código de la feature.

**Veredicto efectivo: APPROVED.** Feature 54 → `done`.
