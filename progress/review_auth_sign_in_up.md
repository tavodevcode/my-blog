# Review — feature 8 (auth_sign_in_up)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Sin MCP pencil: fidelidad visual contra
> `progress/design-refs/WLzu1.jpeg` / `c5vZ7X.jpeg` + specs de
> `progress/explore_auth_sign_in_up.md`. La comparación final vía pencil
> queda para el leader.

## Checkpoints

- C1: [x] — 4 archivos base + 4 docs + `.husky/pre-commit` presentes; `./init.sh` exit 0.
- C2: [x] — solo f8 en `in_progress` (NO marcada done, correcto); `progress/current.md` describe la sesión activa.
- C3: [x] — capas respetadas (ui puros, layout recibe datos, fetching solo en `lib/`,
  páginas componen); cero hex fuera de `globals.css` (grep limpio); cero
  `@supabase/supabase-js` en componentes (las actions/queries usan
  `lib/supabase/server`); sin tablas nuevas (RLS n/a); sin `console.log`;
  solo `pnpm-lock.yaml`; `ejemplo-harness-subagentes-main/` y
  `my-blog.ui.lib.pen` intactos (git limpio sobre ambos).
- C4: [x] — los dos fallos de la ronda 1 quedan resueltos (ver "Ronda 2"):
  el verificador es re-ejecutable sin reset y los 5 componentes tienen su
  test RTL colocado al lado.
- C5: [x] con nota — sin archivos basura (capturas en `progress/design-refs/`,
  patrón establecido); `history.md` tiene la entrada de la f7 (la de esta
  sesión llega al cierre). Nota de higiene: el implementer dejó un
  `next dev` corriendo (PID 7111); lo maté al terminar la review.

## Verificación ejecutada por el reviewer

| Comprobación | Resultado |
|---|---|
| `./init.sh` | VERDE (22 files / 121 unit, lint+typecheck limpios, cero hex) |
| `./init.sh --full` (estado heredado del implementer) | **ROJO** — `seed.int.test.ts:21` (ver cambio requerido 1) |
| `pnpm db:reset` + `./init.sh` --full` | VERDE (53 int, build OK, e2e 11 passed / 3 skipped mobile documentados) |
| **Segundo** `pnpm test:int` tras ese --full | **ROJO** otra vez (mismo test) — el verificador no es re-ejecutable |
| `pnpm e2e` dos veces seguidas (criterio de re-ejecutabilidad) | 11 passed / 3 skipped × 2 — el spec en sí ES re-ejecutable (emails únicos) |
| Signup real (trigger) | psql: cada `e2e+<ts>@test.local` tiene fila en `profiles` con `name='E2E Tester'` y `username` = parte local del email; signup deja sesión (e2e: avatar+Write visibles) |
| Signin/signout | cubiertos por `e2e/auth.spec.ts` (re-ejecutado 3 veces en total) |
| Credenciales malas | error inline `role=alert` estilizado (pill accent-secondary), URL se mantiene en `/signin`, heading intacto — e2e verde + `signin-form.test.tsx:53` |
| Rutas protegidas (curl) | `/write`, `/library`, `/dashboard`, `/settings`, `/settings/profile` → **307 + location: /signin** |
| Rutas públicas (curl) | `/`, `/signin`, `/signup`, `/post/<slug-del-seed>` → 200 sin sesión |
| `middleware.int.test.ts` | 7 tests verdes (los 3 previos intactos + 4 nuevos) |
| Password ≥8 | server-side en `src/lib/actions/auth.ts:57` |
| TopNav con sesión | avatar = botón `aria-haspopup=menu` focusable, menú `role=menu/menuitem`, Escape/click-fuera cierran (`user-menu.test.tsx`); en reposo idéntico a wcsxw (Avatar 36 stroke crayon / monograma para avatar null) |

## Fidelidad visual (features de UI)

**APROBADA** (a falta de la verificación final del leader vía pencil)

- Frames comparados: Sign In (`WLzu1`) y Create Account (`c5vZ7X`) a 1440×900.
- Capturas propias: `progress/design-refs/review-f8-signin.png` y
  `review-f8-signup.png` (playwright screenshot contra `pnpm dev`).
- Coincide: composición de dos paneles sin chrome; plate 440×480 rotada -2°
  con stroke crayon + sombra y la misma imagen; cita Playfair 21 itálica +
  caption Geist; 4 sparkles; logo 36 + gusblog Playfair 26/700; heading 34/700
  + sub; toggle 360×44 con segmento activo accent-primary y outline crayon;
  campos blancos 360×46 con iconos muted (name solo en signup, eye en
  password); Forgot Row solo en Sign In / Password Hint Row solo en signup;
  submit primary 360×42; divider "or"; Google secondary; legal Geist 11.
- Desviaciones: ninguna de layout, color o tipografía. Micro-diferencias de
  wrap de texto (la cita parte en otra palabra; el hint de password ocupa
  2 líneas dentro de los 360px vs 1 línea más ancha en el frame) — dentro
  del criterio "los textos pueden diferir; la composición no". El punto
  negro abajo-izquierda de las capturas es el dev-indicator de Next, no
  pertenece a la app.

## Cambios requeridos

1. **El verificador ejecutable no es re-ejecutable tras la f8 (bloqueante).**
   `e2e/auth.spec.ts` crea usuarios reales sin avatar y
   `src/lib/supabase/seed.int.test.ts:18-22` itera **todos** los profiles
   exigiendo `avatar_url ~ /^\/images\//` → tras cualquier `pnpm e2e`, el
   siguiente `pnpm test:int` (y por tanto `./init.sh --full`, que NO hace
   reset) falla con `TypeError: .toMatch() expects to receive a string, but
   got object`. Lo reproduje: --full verde sobre DB fresca → segundo
   test:int ROJO. Así quedó el repo al entregar (mi primera pasada de --full
   fue roja) y así quedará para cualquier sesión futura. Arréglalo en la f8,
   p. ej.: (a) acotar la aserción de `seed.int.test.ts` a los perfiles del
   seed (excluir `username like 'e2e+%'` o filtrar por la lista del seed),
   o (b) cleanup de los usuarios `e2e+*@test.local` al final de
   `e2e/auth.spec.ts` (service role), o (c) `db:reset` antes de test:int en
   el paso 10 de `init.sh --full`. Documenta la opción elegida en
   `progress/impl_auth_sign_in_up.md`.
2. **Tests colocados faltantes** (CHECKPOINTS C4: "todo componente/util
   nuevo tiene su test unitario colocado al lado"; precedente: el 100% de
   `components/ui/` lo cumple): `auth-form-panel.tsx`,
   `auth-illustration-panel.tsx`, `auth-text-field.tsx`,
   `auth-password-field.tsx` y `crayon-field-outline.tsx` no tienen test
   propio. Su comportamiento está cubierto vía `page.test.tsx` y los tests
   de formularios (es buena cobertura, no lo niego), pero la convención
   escrita exige el test al lado. Añade al menos los de los dos primitivos
   interactivos/reutilizables (`auth-text-field`, `auth-password-field`) y
   los de los dos paneles, o gana la excepción documentándola en
   `docs/conventions.md` — decisión del leader, no mía.

## Lo que está bien (para no repetirlo en la siguiente ronda)

- Server Actions limpias con errores tipados, mensaje único anti-enumeración
  en signin, `options.data.name` según el contrato del trigger.
- Middleware con el patrón oficial @supabase/ssr, redirect que copia cookies,
  protección antes del 404 y 4 int tests nuevos sin romper los previos.
- UserMenu accesible de verdad (haspopup/expanded/menu/menuitem/Escape/click
  fuera) y visualmente idéntico en reposo.
- E2E con emails únicos re-ejecutable consigo mismo, skips mobile legítimos
  y documentados (precedente f7/f21).
- Decisiones aceptadas respetadas: Google deshabilitado honesto, Forgot →
  `/reset-password`, signout en el avatar.

## Estado al cerrar la review

- Dev servers muertos (PID 7111 incluido). DB reseteada (`pnpm db:reset`) y
  `pnpm test:int` verde como línea base. Feature 8 sigue `in_progress`.

## Ronda 2

> Reviewer (segunda ronda), 2026-06-11. Alcance: verificar los 2 cambios
> requeridos y ausencia de regresiones. El resto del review de la ronda 1
> (fidelidad visual incluida) ya estaba aprobado y no se reabre.

**Veredicto de la ronda: APPROVED.**

### Cambio 1 — re-ejecutabilidad (RESUELTO)

Solución verificada en `src/lib/supabase/seed.int.test.ts`: es exactamente
la opción (a) elegida por el leader.

- `SEED_USERNAMES` (líneas 11-18) contiene los 6 usernames y coinciden 1:1
  con `supabase/seed.sql` (verificado por grep: mayalinde, eliasvera,
  junokade, irisokafor, tomasrey, saralowe). Comentario de intención presente.
- La query de profiles filtra `.in('username', SEED_USERNAMES)` y el conteo
  pasó de `>= 6` global a **igualdad exacta** `toHaveLength(6)` sobre el
  subconjunto del seed: más estricto e inmune a usuarios e2e. Las aserciones
  de avatar quedan acotadas a ese subconjunto.
- Los demás tests del archivo (topics ≥8, posts published ≥20, post_topics,
  claps) no necesitan acotación: los usuarios e2e no crean esas filas. OK.
- `init.sh` NO se tocó (git status limpio sobre él) y `e2e/auth.spec.ts` NO
  añadió cleanup/service-role (grep de `service_role|cleanup|delete|afterAll`
  vacío). Conforme a la decisión del leader.

Secuencia completa ejecutada por este reviewer, en orden y sin resets
intermedios tras el paso 1:

| Paso | Resultado |
|---|---|
| 1. `pnpm db:reset` | OK (migración + seed) |
| 2. `./init.sh --full` | **VERDE** (27 files / 141 unit, lint+typecheck limpios, cero hex, int verdes, build OK, e2e 11 passed / 3 skipped mobile documentados) |
| 3. `pnpm e2e` de nuevo | 11 passed / 3 skipped; psql confirma **2 usuarios `e2e%` acumulados** en `profiles` (sin reset) |
| 4. `pnpm test:int` SIN reset | **VERDE: 13 files / 53 tests** — el paso que en la ronda 1 era ROJO |
| 5. `./init.sh` final | **VERDE** (141 unit) |

### Cambio 2 — tests colocados (RESUELTO)

Los 5 tests existen al lado de su componente y son RTL reales, no smoke
vacíos (leídos completos):

- `crayon-field-outline.test.tsx` (3 tests): `aria-hidden` +
  `pointer-events-none`; viewBox 320×44 con `preserveAspectRatio='none'`;
  stroke `currentColor`/1.3 vía clase `text-crayon` (cero hex).
- `auth-text-field.test.tsx` (5): label sr-only asociado vía
  `getByLabelText`; defaults vs props `type`/`autoComplete`/`required`;
  icono `aria-hidden` muted; geometry 360×46; slot `trailing`.
- `auth-password-field.test.tsx` (3): arranca `type=password` requerido;
  eye toggle con `userEvent.click` alterna `password↔text`, `aria-pressed`
  true/false y label estable "Show password"; `name` default y sustituible.
- `auth-illustration-panel.test.tsx` (4): cita/caption por props con clases
  de fuente; plate decorativa `alt=''` rotada con `border-crayon` +
  `shadow-crayon`; 4 sparkles `aria-hidden`; `getByRole('complementary')`
  620 fijo.
- `auth-form-panel.test.tsx` (5): h1 + subheading + children por rol; toggle
  como `navigation` "Authentication" con links reales `/signin`/`/signup` y
  `aria-current` en ambos estados; Google `toBeDisabled` con `title`; marca
  y legal.

Total 20 tests nuevos; unit pasa de 121 a 141. Convención cumplida, sin
necesidad de excepción en `docs/conventions.md`.

### Sin regresiones

- `./init.sh` final VERDE (paso 5 de la tabla).
- `pgrep -fl 'next dev|next-server|playwright'` vacío al cerrar: sin dev
  servers huérfanos esta vez.
- Feature 8 sigue `in_progress` en `feature_list.json` (única in_progress;
  NO marcada done — correcto, eso le toca al leader).
- Grep de hex (`#xxx…`) y de `supabase-js` sobre los 6 archivos tocados en
  la ronda 2 (los 5 tests nuevos + `seed.int.test.ts`): limpio.
- La fidelidad visual aprobada en la ronda 1 no se ve afectada: la ronda 2
  solo añade archivos de test y acota aserciones de un int test.

### Estado al cerrar la ronda 2

La DB queda con los 2 usuarios `e2e%` acumulados **a propósito**: es la
prueba viva de que `pnpm test:int` ya no depende de una DB recién reseteada.
Sin procesos huérfanos.
