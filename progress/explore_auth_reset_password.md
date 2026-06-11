# Explore — Reset Password flow (feature 9: auth_reset_password)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 5) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/{BBocL,c7b1zI,r4RbTx}.jpeg` son la
> fuente de verdad. Las 3 pantallas REUTILIZAN el layout auth de la f8
> (`auth-illustration-panel`, `auth-form-panel`, `auth-text-field`,
> `auth-password-field`, logo, legal) — NO dupliques nada.

## ⚠️ Nodos `enabled:false` en los frames

Los frames del .pen contienen restos deshabilitados (toggle Sign in/Create,
divider "or", botón Google, campos extra). **Solo se renderiza lo
habilitado** — listado abajo. Ninguna de las 3 pantallas lleva toggle,
divider ni Google.

## `/reset-password` — frame `BBocL` (form `FJnep`)

- Panel izq: mismo Story Plate/sparkles de la f8; cita «"Even the best
  stories lose their keys sometimes."» — caption "… page three".
- Form (gap 20, todo width 360): logo auth (36 + Playfair 26/700) →
  heading "Reset your password" Playfair 34/700 + sub "Enter your email
  and we'll send you a link to choose a new one." Inter 14 → campo email
  (igual f8) → Button Primary 360×42 "Send reset link" → **Back to sign
  in** (gap 6: lucide `arrow-left` 14 `$accent-primary` + "Back to sign
  in" Inter 14/500 `$accent-primary`, link a `/signin`) → legal "No email
  after a few minutes? Check your spam folder, or write to
  hello@gusblog.com." Geist 11 lh 1.5 centrado.

## `/check-email` — frame `c7b1zI` (form `T53jn`)

- Panel izq: cita «"The mail always arrives, eventually."» — "… page five".
- Form: logo → **Mail Mark 64×64** (la MISMA geometry del crayon circle
  escalada a 64, fill `$accent-secondary`, stroke crayon 1.5, con lucide
  `mail-open` 28 `$text-primary` centrado) → heading "Check your inbox" +
  sub "We sent a reset link to {email}. It expires in 24 hours." (email
  REAL del solicitante — pásalo por query param y muéstralo; si falta,
  copy genérico) → Button Primary **145×42 "Resend email"** (reenvía con
  el mismo email — acción real, no decorativa) → Back to sign in (igual) →
  legal "Didn't get it? Check your spam folder, or try another email
  address.".

## `/new-password` — frame `r4RbTx` (form `YHqoj`)

- Panel izq: cita «"A fresh key for an old door."» — "… page four".
- Form: logo → heading "Choose a new password" + sub "Almost there — make
  this one memorable." → campos (gap 14): password "New password" (lock +
  eye) y repeat "Repeat new password" (lucide **`lock-keyhole`** + eye) →
  hint row (sparkles 12 `$accent-primary` + "At least 8 characters, and
  different from the last one" Geist 12 muted) → Button Primary 360×42
  "Save new password" → legal "You'll stay signed in on this device after
  saving.".

## Funcionalidad (acceptance)

1. `/reset-password`: Server Action →
   `supabase.auth.resetPasswordForEmail(email, { redirectTo:
   '<origin>/new-password' })` → redirect a `/check-email?email=…`. El
   origin debe salir del request/env (local: http://localhost:3000). El
   correo se captura en **Mailpit** (UI http://127.0.0.1:54324). Por
   anti-enumeración, con email desconocido Supabase igual responde OK —
   navega a /check-email igual.
2. Link del correo → abre `/new-password` con **sesión de recovery**. El
   template local de Supabase usa ConfirmationURL → llega con `?code=`:
   resuélvelo con el patrón oficial @supabase/ssr (route handler o
   server-side `exchangeCodeForSession` antes de mostrar el form; consulta
   el patrón actual de la doc de Supabase — tienes el MCP de docs si lo
   necesitas, o usa el conocimiento del repo). Sin sesión de recovery (p.
   ej. visita directa), muestra estado honesto con link a /reset-password
   (sin pantalla rota).
3. Submit de `/new-password`: valida ≥8 y que ambos campos coincidan
   (errores inline como en f8) → `supabase.auth.updateUser({ password })`
   → el usuario QUEDA logueado ("You'll stay signed in…") → redirect `/`.
4. **E2E `e2e/reset-password.spec.ts`** (flujo completo, acceptance):
   - Usa un usuario e2e creado en el propio test (signup, patrón f8) o uno
     del seed; pide reset; espera el correo en la **API REST de Mailpit**
     (`GET http://127.0.0.1:54324/api/v1/messages` y/o `/api/v1/message/<id>`;
     filtra por destinatario para no chocar con otros correos); extrae el
     link; visítalo; cambia la password; signout; signin con la NUEVA
     password → nav con avatar. Re-ejecutable (emails únicos por run y/o
     filtrado por destinatario). Mailpit puede tardar ~segundos: poll con
     timeout, no sleep fijo.
5. RTL: formularios de las 3 pantallas (labels, errores, hint, back link),
   reutilizando los componentes de la f8.

## Notas

- `supabase/config.toml`: verifica `[auth]` site_url/additional_redirect_urls
  para que `redirectTo` a localhost:3000 esté permitido (ajústalo si hace
  falta — es config local, no migración).
- Las rutas van en el route group `(auth)` (sin nav/footer), como f8.
- El middleware de la f8 NO debe bloquear `/new-password` (es pública pero
  requiere recovery session para funcionar — el estado sin sesión lo maneja
  la página, no el middleware).

## Protocolo de fidelidad visual adaptado

1. Implementer: compara contra los 3 JPEG y registra en
   `progress/impl_auth_reset_password.md`.
2. Reviewer: captura las 3 rutas a 1440×900 (`review-f9-reset.png`,
   `review-f9-check.png`, `review-f9-new.png`) y compara. `./init.sh
   --full` OBLIGATORIO (acceptance).
3. Leader: comparación final vía pencil contra BBocL, c7b1zI y r4RbTx.
