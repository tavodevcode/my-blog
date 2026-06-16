# Feature 43 — fix_cover_local_ip_optimizer

> Fix: `next/image` bloquea el cover de Supabase Storage local
> (`dangerouslyAllowLocalIP`). UI no aplica (fix de configuración + e2e).

## Causa raíz (diagnosticada por el leader, re-confirmada empíricamente)

Al renderizar un cover subido a Supabase Storage local, `next/image` devolvía
`400 "url" parameter is not allowed` para
`http://127.0.0.1:54321/storage/v1/object/public/covers/…`.

El `remotePattern` de la f42 en `next.config.ts` es correcto (el matcher
interno de Next devuelve `true`). El problema real: **Next 16 bloquea las IPs
locales/privadas en el optimizador de imágenes por anti-SSRF**
(`images.dangerouslyAllowLocalIP = false` por defecto), AUNQUE la URL coincida
con un remotePattern.

Confirmado en el tipo instalado (Next 16.2.9): el flag existe como
`dangerouslyAllowLocalIP: boolean` en `ImageConfigComplete`
(`node_modules/next/dist/shared/lib/image-config.d.ts:86`) y por defecto es
`false` (`image-config.js:64`). `NextConfig['images']` es `Partial<ImageConfig>`,
así que el flag es asignable **sin ningún cast** (TS estricto contento).

## El fix — `next.config.ts`

Se añade `images.dangerouslyAllowLocalIP`, calculado por `allowLocalImageIP()`:

```ts
function allowLocalImageIP (): boolean {
  if (process.env.NODE_ENV !== 'production') return true
  const host = supabaseHost()
  return host !== undefined && LOCAL_HOSTS.includes(host)
}
```

- **No-producción** (`NODE_ENV !== 'production'`: dev, test, e2e) → `true`.
- **Producción** → `true` SOLO si el host de `NEXT_PUBLIC_SUPABASE_URL` es local
  (`127.0.0.1`/`localhost`); en prod real el host de Storage es público
  (`*.supabase.co`, IP pública) → el flag queda **`false`**.

### Por qué NO en producción

En producción el host de Storage es público, así que el flag no es necesario y
**activarlo sería un vector SSRF**: el optimizador de Next podría ser inducido a
fetchear URLs hacia hosts internos de la red privada (IPs locales/privadas) que
es justo lo que el anti-SSRF de Next 16 bloquea por defecto. Por eso la lógica
es condicional y queda documentada con un comentario en el config.

Se reutiliza el parseo de host de la f42: extraje `supabaseHost()` (parsea
`NEXT_PUBLIC_SUPABASE_URL`) y la constante `LOCAL_HOSTS = ['127.0.0.1',
'localhost']`, que ahora comparten `supabaseRemotePatterns()` y
`allowLocalImageIP()`. Sin `as any`, sin casts.

## Refuerzo del e2e — `e2e/cover-upload.spec.ts`

El e2e de la f42 solo comprobaba la **presencia** del `<img>` del cover, por eso
NO detectó el 400 (el `<img>` seguía en el DOM, roto). El refuerzo:

- Antes del `Publish` (que navega a `/post/[slug]`) se engancha
  `page.waitForResponse(res => res.url().includes('/_next/image') &&
  decodeURIComponent(res.url()).includes(objectPath))` — la respuesta del
  optimizador del cover **subido en este run** (path único, inmune a covers de
  otras runs en los related posts).
- Tras publicar, se exige `optimizerResponse.status() === 200`.

Se descartó leer `naturalWidth > 0`: en el diagnóstico el navegador servía un
`<img>` desde su **HTTP cache** (0 respuestas de red), con `complete:true` y
`naturalWidth:0` heredado de un 400 cacheado de una run previa — frágil.
Escuchar la respuesta de red del optimizador del objeto único (nombre
aleatorio por run → nunca cacheado) es robusto y es exactamente lo que la f42
no hacía.

### Prueba de que el e2e AHORA detecta el fallo

Forzando temporalmente `dangerouslyAllowLocalIP: false` en el config, el e2e
reforzado **falla**:

```
expect(optimizerResponse.status()).toBe(200)
  Expected: 200
  Received: 400
  > 96 |   expect(optimizerResponse.status()).toBe(200)
```

Restaurado el config correcto → e2e verde (2 passed, 2 skipped mobile por
diseño del flujo solo-desktop).

## Verificación empírica del fix — curl al optimizador (antes 400 → después 200)

Procedimiento: `pnpm exec next build` + `pnpm exec next start -pXXXX` (NO `next
dev`, para no chocar con otro dev del proyecto). Stack supabase local arriba.
Objeto de prueba subido al bucket `covers` con un JWT `service_role` (el storage
local espera JWT compacto, no la `sb_secret_` key) → upload HTTP 200, lectura
pública HTTP 200.

URL probada:
`/_next/image?url=<URL pública del cover local>&w=1920&q=75`

| Escenario | `dangerouslyAllowLocalIP` | Resultado del optimizador |
|---|---|---|
| **ANTES** (rama producción, host Storage no local) | `false` | **HTTP 400** `"url" parameter is not allowed` |
| **DESPUÉS** (local/no-prod) | `true` | **HTTP 200**, PNG válido (`89 50 4e 47…`, content-type `image/png`) |

Notas de la prueba:
- El config compilado del build de prod confirma `dangerouslyAllowLocalIP:
  false` en `.next/required-server-files.json`.
- El primer 200 con flag=false fue **caché de imágenes compartida** del otro
  server (mismo `.next/cache/images`); tras `rm -rf .next/cache/images` la rama
  flag=false reproduce el **400** limpio. La rama flag=true devuelve **200** con
  caché limpia.
- Servers de prueba apagados (`pkill -f "next start -pXXXX"`), objeto de
  verificación borrado del bucket, artefactos `/tmp` limpiados. Puertos libres.

## Archivos modificados

- `next.config.ts` — `supabaseHost()`, `LOCAL_HOSTS`, `allowLocalImageIP()` y
  `images.dangerouslyAllowLocalIP` con comentario anti-SSRF. Sin casts.
- `e2e/cover-upload.spec.ts` — aserción de 200 del optimizador del cover
  (`waitForResponse` del objeto único) reemplazando la mera presencia del `<img>`.
- `feature_list.json` — feature 43 a `in_progress`.
- `progress/current.md` — plan de la sesión.

## Resultado de `./init.sh`

```
── 5. Tokens: sin hex fuera de globals.css ──  [OK] Cero literales hex
── 6. Lint (neostandard) ──────────────────  [OK] pnpm lint limpio
── 7. Typecheck (tsc --noEmit) ─────────────  [OK] Typecheck limpio
── 8. Tests unitarios (vitest) ─────────────  [OK] 127 files / 727 passed
[OK] Entorno listo.
```

- `pnpm exec next build` → build de producción OK.
- E2E `cover-upload.spec.ts` (`--workers=2`) → 2 passed, 2 skipped (mobile).
- Cero deps nuevas, cero hex fuera de globals.css, TS estricto, neostandard.

## Restricciones respetadas

- Solo pnpm. Cero dependencias nuevas. Cero hex fuera de globals.css.
- TS estricto (sin `as any`/casts: el flag ya está tipado como `boolean`).
- 727 unit tests intactos. `next.config.ts` es root (no `src/`).
- No se tocó el flaky `a11y-seo.spec.ts:21` (ajeno).

## Pendiente

- NO marcada `done`: la cierra el reviewer tras su veredicto.
