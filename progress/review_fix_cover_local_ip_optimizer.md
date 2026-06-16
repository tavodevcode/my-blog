# Review — feature 43 `fix_cover_local_ip_optimizer`

**Veredicto:** APPROVED

Fix de configuración + refuerzo de e2e. NO es feature de UI (sin cambios en
`src/`, sin frame Pencil) → no aplica protocolo de fidelidad visual.

## Resumen

`next/image` devolvía `400 "url" parameter is not allowed` para el cover de
Supabase Storage local porque Next 16 bloquea por anti-SSRF las IPs
privadas/loopback en el optimizador (`fetchExternalImage` →
`isPrivateIp('127.0.0.1') === true`), aunque la URL coincida con un
`remotePattern`. El fix activa `images.dangerouslyAllowLocalIP` solo en
no-producción o cuando el host de Storage es local, y lo deja `false` en
producción con host público. Verificado empíricamente (curl ANTES 400 /
DESPUÉS 200) y reforzado el e2e para que la regresión no vuelva a colarse.

## Checkpoints (CHECKPOINTS.md)

- C1 — Arnés completo: [x]  `./init.sh` exit 0; 43 features, 1 in_progress.
- C2 — Estado coherente: [x]  Solo la f43 in_progress; `progress/current.md`
  describe la sesión activa; toda feature done con tests.
- C3 — Arquitectura: [x]  Cambios solo en `next.config.ts` (root, no `src/`) y
  `e2e/`. Cero hex fuera de globals.css (init.sh OK). Sin import directo de
  `@supabase/supabase-js`. `ejemplo-harness-subagentes-main/` intacto. Único
  lockfile `pnpm-lock.yaml`. Sin `console.log`/TODO nuevos.
- C4 — Verificación real: [x]  `pnpm lint` + `pnpm typecheck` limpios; 727 unit
  verdes; e2e reforzado en `e2e/`; `next build` OK.
- C5 — Sesión cerrada: [x]  Sin artefactos sospechosos (`.env.local` ausente,
  objetos de prueba del bucket borrados, servers de prueba apagados, `/tmp`
  limpio). Estado de la feature correcto.

## Criterios de aceptación de la feature 43

1. "Tras subir un cover en local, el /_next/image del cover devuelve 200": [x]
   Reproducido por curl (ver tabla empírica abajo).
2. "dangerouslyAllowLocalIP solo en local/no-prod; en prod queda false,
   documentado": [x]  Lógica `allowLocalImageIP()` verificada caso por caso y
   confirmada en el build de prod (ver más abajo). Comentario anti-SSRF presente
   en `next.config.ts:55-64`.
3. "e2e reforzado: falla si el cover no carga de verdad (200 del optimizador)":
   [x]  `e2e/cover-upload.spec.ts:74-96` engancha `waitForResponse` del
   `/_next/image` del objeto único del run y exige `status() === 200`.
4. "Cero hex; init.sh verde; build de prod OK; e2e del cover verde": [x]

## Confirmación CRÍTICA: el flag NO se activa en producción

`allowLocalImageIP()` evaluado en todos los escenarios:

| NODE_ENV   | NEXT_PUBLIC_SUPABASE_URL        | dangerouslyAllowLocalIP |
|------------|---------------------------------|-------------------------|
| production | https://abcdef.supabase.co      | **false** (sin SSRF)    |
| production | http://127.0.0.1:54321          | true (self-host local)  |
| production | http://localhost:54321          | true (self-host local)  |
| production | undefined / "" / inválida       | **false** (default seguro) |
| development| https://abcdef.supabase.co      | true                    |
| test       | https://abcdef.supabase.co      | true                    |

El caso productivo real (host público `*.supabase.co`) → **false**. Además,
`next build` con `NODE_ENV=production` + host público hornea
`dangerouslyAllowLocalIP=false` en `.next/required-server-files.json` (verificado).

Nota técnica (hallazgo del reviewer, no bloqueante): `next start` **re-evalúa
`next.config.ts` con el env de runtime**, así que el determinante efectivo del
flag es el `NEXT_PUBLIC_SUPABASE_URL` del entorno de deploy, no solo el valor
horneado en build. En el deploy productivo ese env es el host público
`*.supabase.co` → `allowLocalImageIP()` devuelve `false` → SSRF cerrado. La
lógica condicional es correcta por ambas vías (build y runtime).

## Verificación empírica (curl al optimizador, mismo build en disco)

Stack supabase local arriba. Objeto PNG subido al bucket `covers` (path único),
server `next start -p 3100`. Controlando el env de runtime que `next.config.ts`
lee (el determinante real del flag):

| Escenario (runtime) | dangerouslyAllowLocalIP | /_next/image del cover local |
|---|---|---|
| ANTES — prod + host público | false | **HTTP 400** `"url" parameter is not allowed` |
| DESPUÉS — prod + host local (== dev/test) | true | **HTTP 200**, PNG válido (`89 50 4e 47…`), `X-Nextjs-Cache: MISS`, content-type image/png |

`X-Nextjs-Cache: MISS` en ambos → respuestas de red reales, no caché. Comprobado
adicionalmente que `isPrivateIp('127.0.0.1') === true` en el módulo de Next
16.2.9, que es lo que dispara el 400 cuando el flag está en false.

## Refuerzo del e2e — análisis

`e2e/cover-upload.spec.ts`:
- El listener `coverOptimizerResponse` se registra ANTES del `Publish` (que
  navega), filtra por `/_next/image` + el `objectPath` único del run, y se
  espera tras navegar a `/post/[slug]`, exigiendo `status() === 200` (línea 96).
- `post-article.tsx` renderiza el hero con `<Image src={cover_image} priority
  sizes='…860px'>`, que genera una URL de optimizador distinta (otro `w`) a la
  del editor → request fresca en el artículo. Path aleatorio por run → nunca
  cacheado → la respuesta de red siempre se captura. La aserción es robusta y
  realmente captura la regresión (consistente con la prueba documentada del
  implementer: forzando flag=false → `Expected 200, Received 400`, y con los
  curls ANTES/DESPUÉS de este review).
- Ambos tests `test.skip(isMobile)` (flujo solo-desktop por el frame P9L6xs) →
  en la suite: 2 passed, 2 skipped (mobile), coherente con el informe.

## Calidad de código

- `next.config.ts`: `dangerouslyAllowLocalIP` es `boolean` en `ImageConfig` de
  Next 16.2.9 (`image-config.d.ts:86`), e `images?: ImageConfig`
  (`config-shared.d.ts:1024`), por lo que es asignable **sin `as any`/cast**.
  Confirmado: el diff no introduce ningún cast. Refactor menor de
  `supabaseRemotePatterns()` reutilizando `LOCAL_HOSTS` (DRY) sin cambiar
  comportamiento.
- neostandard / TS estricto: `pnpm lint` y `pnpm typecheck` limpios.

## Verificaciones ejecutadas por el reviewer

- `./init.sh` → verde (cero hex, lint, typecheck, **727/727 unit**, 127 files).
- `next build` (host público) → OK; flag horneado `false` (verificado en
  `required-server-files.json`).
- `next build` (host local) → OK; flag horneado `true`.
- curl ANTES/DESPUÉS contra el optimizador → 400 / 200 (tabla arriba).
- Repo limpio: sin `.env.local`, objetos de prueba del bucket borrados, servers
  `next start -p 3100` apagados, `/tmp` limpiado.

## Cambios requeridos

Ninguno.
