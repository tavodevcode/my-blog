# Implementación — Feature 9: `auth_reset_password`

> Implementer (sesión reanudada desde el checkpoint `4e0e96b`). Diseño:
> `progress/explore_auth_reset_password.md` + refs
> `progress/design-refs/{BBocL,c7b1zI,r4RbTx}.jpeg`.

## Qué había en el checkpoint `4e0e96b`

- Exploración del leader completa (decisiones de diseño y funcionalidad).
- `AuthFormPanel` extendido (toggle/divider/Google opcionales, slot `badge`,
  `legal` por props) y `AuthPasswordField` con icono configurable.
- 6 ui nuevos **sin tests**: `auth-back-link`, `auth-mail-mark`,
  `reset-password-form`, `resend-email-form`, `new-password-form`,
  `recovery-link-expired`.
- Actions `requestPasswordReset` / `updatePassword` en `lib/actions/auth.ts`
  y route handler `src/app/auth/recovery/route.ts` (exchangeCodeForSession).
- `supabase/config.toml` ya permitía el redirect a
  `http://localhost:3000/new-password`.

## Qué completé en esta sesión

### Rutas (route group `(auth)`, sin nav/footer)

- `src/app/(auth)/reset-password/page.tsx` — BBocL: cita «"Even the best
  stories lose their keys sometimes."» / page three; form email + Send reset
  link + Back to sign in; legal del spam folder. Sin toggle/divider/Google.
- `src/app/(auth)/check-email/page.tsx` — c7b1zI: Mail Mark 64 como `badge`,
  sub con el email REAL (`?email=`), Resend email 145×42 (acción real),
  Back to sign in, legal "Didn't get it?…". Cita page five.
- `src/app/(auth)/new-password/page.tsx` — r4RbTx: con `?code=` redirige a
  `/auth/recovery` (el exchange escribe cookies, cosa que un Server Component
  no puede); con sesión muestra `NewPasswordForm` (lock + lock-keyhole, hint
  sparkles, legal "You'll stay signed in…"); sin sesión muestra
  `RecoveryLinkExpired` con CTA a `/reset-password`. Cita page four.

### Tests (convención C4: colocados, todos los componentes nuevos)

- RTL nuevos: `auth-back-link.test.tsx`, `auth-mail-mark.test.tsx`,
  `reset-password-form.test.tsx`, `resend-email-form.test.tsx`,
  `new-password-form.test.tsx`, `recovery-link-expired.test.tsx`.
- RTL extendidos: `auth-form-panel.test.tsx` (sin toggle/divider/Google
  cuando faltan props; badge + legal por props) y
  `auth-password-field.test.tsx` (icono lock por defecto / lock-keyhole).
- Tests de página (patrón f8): `reset-password/page.test.tsx`,
  `check-email/page.test.tsx` (email real vs copy genérico),
  `new-password/page.test.tsx` (form con sesión, estado honesto sin sesión,
  redirect del `?code=` a `/auth/recovery`).
- E2E `e2e/reset-password.spec.ts`: signup de usuario único por run →
  signout → /signin → Forgot your password? → /reset-password →
  /check-email?email=… → poll a la API REST de Mailpit
  (`/api/v1/search?query=to:<email>` + `/api/v1/message/<id>`, deadline 30s,
  intervalo 500ms — sin sleep fijo, filtrado por destinatario) → link del
  Text del correo → /new-password con sesión → cambio (≥8, coincidencia) →
  queda logueado en `/` → signout → signin con la NUEVA password → avatar.
  Segundo test: /new-password sin sesión muestra el estado honesto.
  Skip mobile legítimo en el flujo con clicks (precedente f7/f8: pantallas
  auth responsive llegan en la f21); el test del estado honesto sí corre en
  mobile.

## Decisiones

1. **`?code=` → `/auth/recovery`**: la página delega el exchange en el route
   handler (ya existía) porque `exchangeCodeForSession` escribe cookies;
   vuelve con URL limpia y el render decide form vs estado expirado con
   `auth.getUser()`.
2. **/check-email sin `?email=`**: copy genérico ("your email address") y
   SIN botón Resend — no habría destinatario al que reenviar. El back link y
   el resto de la pantalla se mantienen.
3. **Legal de /new-password sin sesión**: "Reset links work once and expire
   after 24 hours." en vez de "You'll stay signed in…", que solo tiene
   sentido con el formulario (honestidad sobre fidelidad literal; no existe
   frame para este estado).
4. **Emails e2e `e2e-reset+<ts>@test.local`**: no chocan con el patrón
   `e2e+…` de la f8 y `seed.int.test.ts` sigue acotado a los usernames del
   seed → `pnpm test:int` verde SIN reset tras correr e2e (verificado).
5. Apóstrofes en atributos JSX vía expresión (`{'…\'…'}`): JSX no procesa
   escapes en strings de atributo y neostandard exige comillas simples.

## Verificación

- `./init.sh` (rápido): **verde** — lint limpio, typecheck limpio,
  **36 files / 180 tests unitarios** (línea base f8: 141).
- `pnpm exec playwright test e2e/reset-password.spec.ts`: 3 passed,
  1 skipped (mobile, legítimo).
- `pnpm run e2e` (suite completa): **14 passed, 4 skipped** — auth, home y
  article siguen verdes.
- `pnpm run test:int` DESPUÉS del e2e y SIN `db:reset`: **13 files /
  53 tests verdes** (re-ejecutabilidad de la f8 intacta).
- Supabase + Mailpit arriba durante toda la verificación; dev servers
  matados al terminar (puerto 3000 libre).

## Comparación visual (1440×900, pnpm dev + chromium)

Capturas en `progress/design-refs/impl-f9-{reset,check,new}.png` (+
`impl-f9-new-expired.png` del estado honesto, sin frame en el .pen).

- **/reset-password vs BBocL.jpeg**: fiel — story plate rotada con cita
  page three, logo, heading Playfair, sub, campo email con mail icon,
  Send reset link crayon, Back to sign in con flecha accent, legal centrado.
- **/check-email vs c7b1zI.jpeg**: fiel — Mail Mark 64 accent-secondary con
  mail-open entre logo y heading, sub con email real (capturado con
  june@example.com como el frame), Resend email 145×42, back link y legal.
  Diferencia menor: en el frame hay un hueco vertical grande entre el sub y
  el Resend (restos `enabled:false` del form); la implementación usa el gap
  20 uniforme del panel, igual que el resto de pantallas auth.
- **/new-password vs r4RbTx.jpeg**: fiel — dos campos con lock/lock-keyhole
  + eye, hint row con sparkles, Save new password, legal "You'll stay
  signed in…".

## Archivos tocados en esta sesión

- Nuevos: `src/app/(auth)/{reset-password,check-email,new-password}/page.tsx`
  (+ `page.test.tsx` cada una), 6 `*.test.tsx` de ui,
  `e2e/reset-password.spec.ts`.
- Modificados: `auth-form-panel.test.tsx`, `auth-password-field.test.tsx`,
  `progress/current.md`.

## Pendiente para el reviewer

- `./init.sh --full` (obligatorio por acceptance) + capturas
  `review-f9-*.png` y veredicto. No marqué `done`.
