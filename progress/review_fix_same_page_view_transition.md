# Review — feature 29 fix_same_page_view_transition

**Veredicto:** APPROVED

## Resumen
Bugfix de navegación (sin UI, sin CSS, sin deps). El `TimeoutError` de View
Transition al clicar un ancla de la misma página queda corregido con las 3
partes descritas en el informe. `./init.sh` verde y E2E verde con `--workers=2`
(como indica la tarea). El fallo del E2E con workers por defecto es la flakiness
de auth/concurrencia ya documentada (`a11y-seo.spec.ts:21`), ajena a esta feature.

## Verificación de las 3 partes del fix
- **Parte 1 — `transition-link.tsx`**: guarda `isHashOnly` (`href.startsWith('#')`)
  añadida a `handleClick:64` antes de `preventDefault`. Un href hash-only cae a la
  navegación nativa de `<Link>` (scroll de ancla del navegador, sin tocar la ruta).
  Correcto.
- **Parte 2 — `transition-router-provider.tsx` `navigate()`**: `resolveTargetPathname`
  (líneas 60-67) es SSR-safe — protegido por `typeof window === 'undefined'` y
  `try/catch`, devuelve `null` para no bloquear. En `navigate` (134-138), si
  `targetPathname === pathname` actual se hace `push()`/`replace()` directo SIN
  `document.startViewTransition`. `pathname` está en las deps del `useCallback` (181).
  Cubre hash-only, query distinta y absolutos al mismo pathname. Correcto.
- **Parte 3 — Backstop**: `backstopRef = setTimeout(0)` (173-177) resuelve
  `resolveRef.current?.()` solo si sigue pendiente. Se limpia en el efecto de
  pathname (91-94), en la apertura de la siguiente VT (149-152) y en el cleanup
  del provider (113-116). Sin timers huérfanos.

## Sin regresiones
- El `setTimeout(0)` (macrotask) NO corta una VT real: en navegación entre rutas el
  commit de pathname dispara el `useEffect([pathname])` (microtask/render, corre
  antes del macrotask), que resuelve el ref y hace `clearTimeout` del backstop antes
  de que dispare. Verificado por E2E: el crossfade entre rutas y el foco al `<h1>`
  (features 24/28) siguen funcionando.
- Reduced-motion intacto (rama 140-143, test unit verde).
- Navegación entre rutas distintas SÍ abre VT (test unit "pathname distinto" verde).

## Tests
- Unit `transition-link.test.tsx`: "href hash-only (#foo): NO llama navigate" ✓
- Unit `transition-router-provider.test.tsx`: same-page hash-only NO abre VT ✓,
  same-page query distinta NO abre VT ✓, pathname distinto SÍ abre VT (control) ✓
- E2E `view-transitions.spec.ts:35`: ancla same-page (#latest) con `page.on('pageerror')`,
  verifica `#latest` en viewport y cero `TimeoutError/timeout in DOM update`.
  Pasa en desktop-1440 y mobile-390.

## Fidelidad visual
**N/A** — feature de comportamiento de navegación; no toca UI, layout, tokens ni CSS.
El protocolo visual de `docs/verification.md` no aplica.

## Reglas duras
- Cero deps nuevas (`package.json`/`pnpm-lock.yaml` sin cambios).
- Cero hex fuera de globals.css (`./init.sh` paso 5 verde; la feature no toca CSS).
- neostandard + TS estricto verdes (lint + typecheck OK).
- Arquitectura respetada: cambios solo en `components/ui` y `components/providers`,
  sin fetching ni Supabase.

## Checkpoints (C1-C5)
- C1: [x] `./init.sh` exit 0; arnés y docs completos.
- C2: [x] 1 feature in_progress (la 29, a punto de cerrarse); features done con tests verdes.
- C3: [x] 4 capas respetadas; cero hex; sin supabase-js directo; solo pnpm-lock.yaml.
- C4: [x] tests unit junto al código; lint+typecheck limpios; E2E presente; `./init.sh --full`
  ejecutado (E2E verde con `--workers=2`); 601 unit verdes.
- C5: [x] sin archivos sospechosos sin trackear; estado de la feature correcto.

## Comandos ejecutados
- `./init.sh` → [OK] Entorno listo. 601 passed / 111 files. Lint, typecheck, hex OK.
- `pnpm exec supabase status` → local arriba.
- `./init.sh --full` → lint/typecheck/unit/int/build verdes; E2E con workers por defecto
  falló SOLO en `a11y-seo.spec.ts:21` (flakiness de auth/concurrencia documentada).
- `pnpm exec playwright test --workers=2` → **87 passed, 21 skipped, 0 failed**.
- `pnpm exec playwright test --workers=2 view-transitions a11y-seo` → **17 passed**;
  el test nuevo verde en ambos viewports y la regresión de foco (24/28) verde.

## Nota (no bloqueante)
La suite E2E completa requiere `--workers=2` para evitar el fallo flaky conocido de
auth en `a11y-seo.spec.ts:21`. Conviene considerar fijar `workers` en la config de
Playwright o aislar ese spec para que `./init.sh --full` sea verde por defecto; no es
una regresión de esta feature.
