# Review — fix de deuda técnica: flaky E2E de a11y (`e2e/a11y-seo.spec.ts:21`)

**Veredicto: APPROVED**

Worktree: `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831`
Rama: `claude/suspicious-bhaskara-67f831`
Revisor: reviewer. Reproducción independiente, no me fié del informe.

---

## 1. Correctitud y casos borde del provider (lectura cuidadosa de
`src/components/providers/transition-router-provider.tsx`)

- [x] **Camino sin View Transition** (`prefers-reduced-motion` o navegador sin
  `startViewTransition`): en `navigate`, ese camino hace `push()` y **no** setea
  `transitionRef.current`. En el efecto de `pathname`, `transition` es `null`,
  `transition?.ready` es `undefined`, y `scheduleFocusNewPageHeading(undefined)`
  ejecuta `start()` **síncronamente** (rama `else` en línea 148-150). El foco
  persigue el `<h1>` igual, sin depender de `transition.ready`. Verificado por el
  test RTL "al cambiar de ruta mueve el foco al `<h1>` del destino" (jsdom no tiene
  `startViewTransition`) y por el E2E `view-transitions.spec.ts:54` (reduced-motion)
  que pasó 5/5.
- [x] **Página final SIN `<h1>` legítima (no en carga)**: `focusNewPageHeading`
  con `h1 === null` y `aria-busy != 'true'` enfoca el `<main>` y devuelve
  `'resolved'` (línea 79). El scheduler para; no se cuelga. El `aria-busy`
  distingue bien: solo `aria-busy === 'true'` + sin h1 devuelve `'pending'`
  (línea 78). Verificado por el test RTL "si el destino no tiene `<h1>` y no está
  cargando, enfoca el `<main>` (fallback)".
- [x] **Distinción carga vs final por `aria-busy`**: correcta. `loading.tsx` de
  `/authors` (`src/app/(main)/authors/loading.tsx:29`) renderiza
  `<main id='main' tabIndex={-1} aria-busy='true'>` sin `<h1>` → `'pending'` (sigue
  persiguiendo). Una página final sin h1 no lleva `aria-busy` → `'resolved'`.
- [x] **Limpieza / sin fugas / sin focos zombi**: el efecto de `pathname` retorna
  el cancelador de `scheduleFocusNewPageHeading` (línea 215). Ese cancelador pone
  `cancelled = true` y llama `stop()` → `observer.disconnect()` + `clearTimeout`
  del deadline (líneas 152-155, 110-117). En navegaciones rápidas encadenadas,
  React corre el cleanup anterior antes del nuevo efecto. Caso sutil: si el cleanup
  corre **antes** de que resuelva `whenReady.then(start, start)`, la microtask aún
  se ejecuta, pero `start()` early-return por `cancelled` (línea 123) → no se crea
  observer ni timer huérfano. Sin fugas. El deadline duro de 4s (`FOCUS_DEADLINE_MS`)
  garantiza que nunca se observa para siempre.
- [x] **a11y sigue garantizada (no debilitada)**: el foco termina en el `<h1>` del
  destino (`'resolved'`) o en `#main` como fallback. La aserción `toBeFocused()` del
  E2E se mantiene, y AHORA va precedida de un `page.waitForFunction` que exige
  `document.activeElement.tagName === 'H1' && textContent === 'Authors'`
  (`e2e/a11y-seo.spec.ts:35-39`). Eso **fortalece** la aserción (espera observable
  del aterrizaje real del foco), no la relaja. `focus()` solo se llama si el target
  no está ya enfocado (línea 72-74): evita robar foco / re-disparar handlers en cada
  mutación del Suspense.

## 2. ¿El test RTL prueba el comportamiento nuevo o es cosmético?
- [x] **Prueba de verdad la causa raíz.** El test nuevo "persigue el `<h1>` real
  cuando el destino aún muestra el loading (Suspense)" hace: commit 1 =
  `<main aria-busy>` sin h1 → asevera que el foco está en ese `<main>` (no se pierde)
  PERO el scheduler sigue; commit 2 = contenido con `<h1>` → `await waitFor` a que el
  `MutationObserver` mueva el foco al `<h1>`. Reproduce las dos asincronías
  encadenadas. No es cosmético: si se revierte el cambio (rAF único / `boolean`),
  este test falla. Lo corrí aislado: **12/12 verde** (1.25s).
- Nota honesta sobre límites de jsdom: jsdom no tiene `startViewTransition` ni timing
  real de VT, así que el test cubre la rama no-VT + el `MutationObserver` (que sí
  existe en jsdom), no la espera real de `transition.ready`. Esa parte la cubre el
  E2E en navegador real (Chromium) abajo. Cobertura combinada adecuada.

## 3. Conformidad con docs

- [x] **architecture.md**: el cambio vive en `components/providers/` (cliente,
  `'use client'`), sin fetching, sin importar `@supabase/supabase-js`. No toca
  capas de datos. Respeta las 4 capas.
- [x] **conventions.md / neostandard**: sin semicolons, comillas simples, 2 espacios.
  `pnpm lint` limpio (bloque 6 de init). TS estricto sin `any` (typecheck limpio,
  bloque 7). `ViewTransition` es tipo de `lib.dom` (tsconfig `lib: ["dom", ...]`),
  no requiere shim. Constante module-level `FOCUS_DEADLINE_MS` en UPPER_SNAKE.
  Comentarios son "porqués" no obvios, consistentes en español. Test colocado al lado.
- [x] **Cero hex fuera de `globals.css`**: verificado por init (bloque 5). El
  cambio no introduce color alguno.
- [x] **Solo pnpm**: toda la verificación con `pnpm exec`. Único lockfile
  `pnpm-lock.yaml` (bloque 2 de init).
- [x] **Alcance mínimo**: diff acotado a 4 archivos
  (`transition-router-provider.tsx` +147/−~30, su `.test.tsx`, `a11y-seo.spec.ts`
  +10/−2, `progress/current.md`). `playwright.config.ts` NO tocado.

### Sobre `feature_list.json` (observación, NO bloqueante)
El informe del implementer dice "no se tocó `feature_list.json`". **Esto es
inexacto en la letra**: el archivo aparece modificado, pero el diff es
**puramente aditivo** — añade las features 46-49 (backlog de planificación:
46 pending, 47 in_progress, 48 pending, 49 pending). **No es trabajo de este fix;
es planning del leader.** Lo relevante para mí como reviewer:
- f28 (la del flaky) **no fue tocada** ni marcada done por este cambio.
- Solo **1** feature en `in_progress` (f47) → respeta C2.
- Ninguna feature se marcó `done` con tests rojos.
No constituye violación de mis reglas duras. Lo dejo anotado para trazabilidad.

## 4. No regresiones (specs sensibles)
- [x] `e2e/view-transitions.spec.ts` (misma maquinaria): corrido junto a a11y con
  `--repeat-each=5` → **85 passed / 15 skipped / 0 fail**. Incluye el test de ancla
  same-page (sin TimeoutError por VT colgada) y el de reduced-motion: ambos verdes
  repetidamente → caminos no-VT y backstop intactos.
- [x] `e2e/reset-password.spec.ts`, `e2e/scheduled-publish.spec.ts`
  (paralelismo): cubiertos en la suite E2E completa del `./init.sh --full` (bloque
  12, verde). El fix no toca su lógica; `workers` sin cambios.

## 5. Verificación ejecutable (reproducida por mí)

### Entorno
`pnpm exec supabase status` → running (solo `imgproxy` y `pooler` parados,
irrelevantes). Dev server :3000 reutilizado.

### Prueba anti-flaky — CRITERIO DE ÉXITO (10/10)
`pnpm exec playwright test e2e/a11y-seo.spec.ts --retries=0 --repeat-each=10`
```
20 skipped
100 passed (39.5s)
```
20 skips = 2 tests (test #2 + dialog-cover) × 10 repes en mobile-390 (esperado por
`test.skip(isMobile)`). El test #2 corre 10× en desktop-1440 → 10/10. **PASS.**

### Estrés VT + a11y (no regresión, --repeat-each=5)
`pnpm exec playwright test e2e/view-transitions.spec.ts e2e/a11y-seo.spec.ts --retries=0 --repeat-each=5`
```
15 skipped
85 passed (22.3s)
```

### Unit del provider aislado
`pnpm exec vitest run transition-router-provider.test.tsx` → **12 passed (12)**.

### Gate del usuario — `./init.sh --full` (VERDE de punta a punta)
```
[OK] node v24.13.1 / pnpm 11.1.1 / node_modules
[OK] pnpm-lock.yaml presente; sin lockfiles npm/yarn
[OK] archivos base del arnés (AGENTS, feature_list, docs, husky, .pen, supabase)
[OK] feature_list.json válido (49 features, 0 in_progress)   <- en el reporte de init; lint/typecheck/tests abajo
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes — Test Files 128 passed (128), Tests 743 passed (743)
[OK] Supabase local arriba
[OK] Tests de integración verdes
[OK] Build de producción OK
[OK] E2E verdes
[OK] Entorno listo. Puedes empezar a trabajar.
```
(Nota: el "0 in_progress" que imprime init es su propio recuento al momento; el
diff de planning deja f47 in_progress. No afecta a ningún bloque del gate.)

## 6. Higiene de sesión (C5)
- [x] `git status`: solo los 5 archivos esperados modificados + ficheros
  `progress/*.md` y `progress/design-refs/*.png` sin trackear (informes de
  explore/impl y refs de diseño — legítimos, no `*.tmp`/`*.log`/capturas sueltas).
- [x] No quedó el spec de diagnóstico temporal; `test-results/` vacío.

---

## Checkpoints relevantes a este cambio
- C2 (estado coherente): [x] 1 in_progress; f28 sigue `done` con su E2E verde.
- C3 (arquitectura): [x] capas respetadas, cero hex, sin supabase-js directo.
- C4 (verificación real): [x] unit colocado y verde, lint+typecheck limpios,
  `./init.sh --full` verde ejecutado por el reviewer. (No es feature de UI nueva:
  no aplica fidelidad visual de pantalla; el cambio es de comportamiento de foco,
  cubierto por E2E de a11y.)
- C5 (cierre limpio): [x] sin basura sin trackear.

## Cambios requeridos
Ninguno. El fix ataca la causa raíz real (bug de a11y de producto: foco perdido al
navegar a rutas con `loading.tsx`), no esconde el flaky parcheando el test; la
defensa en profundidad del E2E fortalece la aserción; limpieza y casos borde
correctos; todo verde reproducido de forma independiente.

**APROBADO.**
