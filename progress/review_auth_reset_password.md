# Review — feature 9 `auth_reset_password`

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Evidencia ejecutada de primera mano (no se aceptó la
> palabra del implementer): `./init.sh`, `./init.sh --full`, re-ejecución del
> spec E2E, checks manuales por Playwright/curl contra `pnpm dev` + Mailpit,
> y comparación visual de capturas propias vs los 3 JPEG de referencia.

## Checkpoints

- C1: [x] — 4 archivos base + 4 docs + `.husky/pre-commit` presentes; `./init.sh` exit 0.
- C2: [x] — `feature_list.json` válido con exactamente 1 `in_progress` (la 9; el otro match de grep es el enum `valid_status`); `progress/current.md` describe la sesión activa de la f9.
- C3: [x] — Capas respetadas (detalle abajo); **cero hex fuera de `globals.css`** (grep manual + gate de init.sh); cero `supabase-js` directo en `src/components/` y `src/app/`; sin cambios en `supabase/migrations/` (RLS intacta); cero `console.log` y cero TODO/FIXME en los archivos de la f9; único lockfile `pnpm-lock.yaml`; `my-blog.ui.lib.pen` y `ejemplo-harness-subagentes-main/` sin modificaciones (`git status` limpio en ambos).
- C4: [x] — Tests colocados en TODOS los ui nuevos (detalle abajo); lint y typecheck limpios; E2E real en `e2e/reset-password.spec.ts`; `./init.sh --full` ejecutado por el reviewer y **verde**; veredicto de fidelidad visual en este archivo; `pnpm test:unit` 36 files / 180 tests verdes (línea base f8: 141 → +39).
- C5: [x] — Untracked solo legítimos (informe del implementer, capturas en `progress/design-refs/` donde ya se trackean las de f3-f8); `history.md` tiene la entrada de la última sesión cerrada (f8); la f9 sigue `in_progress` (correcto: el implementer NO la marcó done, el cierre es del leader).

## Verificación ejecutada (criterios específicos F9)

1. **Flujo REAL completo** —
   - `pnpm exec playwright test e2e/reset-password.spec.ts`: **3 passed, 1 skipped** (skip mobile legítimo, precedente f7/f8; el test del estado honesto SÍ corre en mobile). El spec cubre el acceptance entero: signup propio → signout → /signin → "Forgot your password?" → /reset-password → /check-email?email=… → poll a la API REST de Mailpit (`/api/v1/search?query=to:<email>`, deadline 30s, sin sleep fijo) → link del correo → /new-password con sesión de recovery → cambio de password (≥8 + coincidencia) → queda logueado → signout → **signin con la NUEVA password** → avatar.
   - Verificación independiente del reviewer (script Playwright propio + curl, usuario del seed `maya.linde@gusblog.dev`): solicitud desde la página → `/check-email?email=maya.linde%40gusblog.dev` → **curl a Mailpit: 1 mensaje "Reset Your Password"** para maya → su link `/auth/v1/verify…` abre **/new-password con el formulario visible** (sesión de recovery real).
2. **/new-password visita directa sin code** — contexto de navegador limpio: muestra el estado honesto "This reset link has expired or was already used…" con CTA `Request a new link` → `href=/reset-password`. Verificado en vivo + cubierto por E2E (desktop y mobile) + RTL + test de página.
3. **Anti-enumeración** — email inexistente (`nobody-f9-review-<ts>@test.local`) desde /reset-password navega igual a `/check-email?email=…` sin error; **curl a Mailpit: 0 mensajes** para ese destinatario (no se filtra existencia, no se envía nada). La action solo distingue el rate limit (`over_email_send_rate_limit`), que no enumera.
4. **Resend real** — `resend-email-form.tsx` reutiliza `requestPasswordReset` con el email del solicitante vía hidden input (acción real, no decorativa); el RTL lo verifica con el FormData capturado (`formData.get('email')`).
5. **Tests RTL colocados en los 6 ui nuevos** — `auth-back-link.test.tsx` (href + accent + icono decorativo), `auth-mail-mark.test.tsx` (64×64, fill accent-secondary, aria-hidden), `reset-password-form.test.tsx` (label/name/required, FormData a la action, error inline con role alert), `resend-email-form.test.tsx` (145×42, hidden email, rate limit), `new-password-form.test.tsx` (names password/repeat, hint row, **icono lock-keyhole en Repeat**, FormData, error), `recovery-link-expired.test.tsx` (copy honesto + CTA). Además `auth-form-panel.test.tsx` y `auth-password-field.test.tsx` extendidos por las nuevas props. Todos sustantivos (roles, textos, atributos — no smoke tests). Tests de página para las 3 rutas (5-7 its cada uno, incluido el redirect de `?code=` a `/auth/recovery`).
6. **Re-ejecutabilidad** — tras `pnpm e2e` (dentro del `--full`) y la re-ejecución del spec: `pnpm run test:int` SIN reset → **13 files / 53 tests verdes**. Emails e2e `e2e-reset+<ts>@test.local` únicos por run.
7. **Verificación completa** — `./init.sh` verde (lint, typecheck, 180 unit). `./init.sh --full` verde: Supabase arriba, **test:int verdes, build de producción OK, E2E verdes** (suite completa). Capturas propias a 1440×900 tomadas y comparadas (abajo). Dev servers matados: `pgrep -f "next dev"` limpio.
8. **Arquitectura** —
   - Cero hex fuera de `globals.css`; cero `@supabase/supabase-js` en componentes; los componentes ui solo reciben props (cero fetching); `"use client"` solo en las hojas con interactividad real (los 3 forms con `useActionState`); las páginas componen y delegan en `lib/actions`.
   - **Route handler `/auth/recovery` con el patrón @supabase/ssr correcto**: `exchangeCodeForSession` en el route handler (que SÍ escribe cookies), no en el Server Component; /new-password redirige el `?code=` ahí y decide form vs estado expirado con `auth.getUser()` en URL limpia. El uso de un route handler en vez de Server Action está justificado (es un GET desde el link del correo) y documentado en el propio archivo.
   - `.pen` y `ejemplo-harness-subagentes-main/` intactos. Feature 9 **NO** marcada done (queda para el leader tras su comparación pencil).
   - neostandard: lint limpio; kebab-case en archivos, PascalCase en componentes, actions con verbos (`requestPasswordReset`, `updatePassword`).

## Fidelidad visual (features de UI)

**APROBADA**

- Frames comparados a 1440×900 (capturas propias del reviewer, `pnpm dev` + chromium):
  - `progress/design-refs/review-f9-reset.png` vs `BBocL.jpeg` (/reset-password)
  - `progress/design-refs/review-f9-check.png` vs `c7b1zI.jpeg` (/check-email, con email real en el sub)
  - `progress/design-refs/review-f9-new.png` vs `r4RbTx.jpeg` (/new-password con sesión de recovery real del link de Mailpit)
- **/reset-password**: fiel — story plate rotada con cita "Even the best stories lose their keys sometimes." / page three, logo crayon + gusblog Playfair, heading "Reset your password" Playfair bold, sub Inter, campo email con mail icon y outline crayon, botón crayon "Send reset link", "← Back to sign in" en accent-primary, legal Geist centrado del spam folder. Sin toggle/divider/Google, correcto (nodos enabled:false).
- **/check-email**: fiel — Mail Mark 64 accent-secondary con mail-open entre logo y heading, "Check your inbox", sub con el email REAL del solicitante, Resend email 145×42 crayon, back link, legal "Didn't get it?…". Desviación menor aceptada: el frame conserva un hueco vertical grande entre sub y Resend (restos `enabled:false` del form); la implementación usa el gap 20 uniforme del panel auth, coherente con f8 — documentado por el implementer.
- **/new-password**: fiel — heading "Choose a new password", sub, campos New/Repeat con lock/lock-keyhole + eye, hint row sparkles accent-primary "At least 8 characters…", "Save new password" crayon, legal "You'll stay signed in on this device after saving.". Cita page four. (El punto oscuro en la esquina inferior izquierda de la captura es el indicador de Next dev tools, no parte de la UI.)
- Estado expirado sin frame en el .pen: sobrio y coherente con los estilos auth (sin pantalla rota); legal ajustado con honestidad ("Reset links work once and expire after 24 hours.") — decisión razonable y documentada.
- Desviaciones: **ninguna evidente** más allá del hueco del frame de check-email ya justificado. Comparación final autoritativa vía MCP pencil queda para el leader (el reviewer no tiene pencil en esta sesión).

## Observaciones no bloqueantes

1. `src/app/auth/recovery/route.ts` no tiene unit test colocado; su cobertura es el E2E real (link de Mailpit → exchange → sesión) más el test de página del redirect del `?code=`. Aceptable: mockear `exchangeCodeForSession` aportaría menos que el flujo real ya verificado, y C4 habla de componentes/utils.
2. `requestPasswordReset` usa `headers().get('origin') ?? 'http://localhost:3000'` — correcto en local y para server actions (el browser siempre manda Origin en el POST); si algún despliegue futuro corre detrás de un proxy raro, revisar. No afecta el acceptance actual.

## Cambios requeridos

Ninguno.
