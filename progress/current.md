# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** 9 — `auth_reset_password`
- **Inicio:** 2026-06-11
- **Agente:** leader → implementer → reviewer

## Plan

- Línea base: `./init.sh` verde (141 unit) tras cerrar la f8; Supabase
  arriba; Mailpit en http://127.0.0.1:54324.
- Leader exploró BBocL / c7b1zI / r4RbTx (reutilizan el layout auth de la
  f8; nodos enabled:false identificados — sin toggle/divider/Google; Mail
  Mark 64 en check-email; repeat field con lock-keyhole en new-password).
  Hallazgos y decisiones en `progress/explore_auth_reset_password.md`;
  refs `{BBocL,c7b1zI,r4RbTx}.jpeg`.
- Lanzar implementer: 3 rutas (auth)/ con resetPasswordForEmail +
  redirectTo /new-password, exchange de recovery session, updateUser, E2E
  leyendo el link vía API REST de Mailpit.
- Lanzar reviewer (--full obligatorio por acceptance).
- Cierre: leader vs los 3 frames vía pencil, feature 9 → done, history,
  commit.

## Bitácora

- Leader: feature 9 `pending` → `in_progress`. Exploración completa
  registrada (exports JPEG).
- Implementer: línea base `./init.sh` verde (141 unit); Supabase y Mailpit
  arriba; `config.toml` ya permite `http://localhost:3000/new-password`.

## Plan del implementer (f9)

- Extender `AuthFormPanel` (toggle/divider/Google opcionales, slot `badge`,
  `legal` por props) y `AuthPasswordField` (icono configurable, lock-keyhole)
  sin romper f8.
- Nuevos ui: `auth-back-link`, `auth-mail-mark`, `reset-password-form`,
  `resend-email-form`, `new-password-form`, `recovery-link-expired` (+ RTL).
- Actions: `requestPasswordReset` (anti-enumeración, redirect a
  /check-email?email=…) y `updatePassword` (≥8, coincidencia, queda logueado).
- Exchange del `?code=`: /new-password redirige a route handler
  `/auth/recovery` que hace `exchangeCodeForSession` (los Server Components
  no pueden escribir cookies) y vuelve con URL limpia.
- E2E `e2e/reset-password.spec.ts` con poll a la API REST de Mailpit
  filtrando por destinatario; comparación visual vs los 3 JPEG.

## Próximo paso

- Implementer trabajando en la f9 (rutas + actions + tests + E2E).
