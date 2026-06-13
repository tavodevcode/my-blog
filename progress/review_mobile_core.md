# Review — feature 21 `mobile_core` (Mobile: componentes y pantallas núcleo)

**Veredicto:** APPROVED

Revisión sobre las 2 sub-tareas (A: `progress/impl_mobile_core_a.md`,
B: `progress/impl_mobile_core_b.md`), contra `docs/architecture.md`,
`docs/conventions.md`, `docs/verification.md`, las specs estructurales de
`progress/explore_mobile_frames.md` y las refs Pencil exportadas en
`progress/design-refs/` (MCP pencil no disponible en esta sesión; refs
exportadas por el leader — mismo workaround documentado que en la f20).

## Resultados de verificación ejecutable

| Comprobación | Resultado |
|---|---|
| `./init.sh` | **VERDE** — lint neostandard limpio, typecheck limpio, **103 files / 522 tests unitarios** verdes, cero hex fuera de `globals.css`, feature_list válido (1 `in_progress`) |
| `pnpm db:reset` previo | OK (reconstrucción completa desde migrations + seed) |
| `./init.sh --full` | **VERDE exit 0** — Supabase arriba, integración verde, build de producción OK, **E2E verdes en AMBOS projects** (desktop-1440 y mobile-390; 68 tests listados en 15 files = 48 passed + 20 skipped honestos) |
| Scroll horizontal a 390px | `false` en `/`, `/post/el-rio-recuerda`, `/signin` y `/write` (assert programático propio sobre `next start`, además del que trae el spec) |

## Criterios de aceptación (feature_list.json id 21)

1. **A 390px: tab bar fija, mobile nav y layouts según frames Mobile/*** → ✅.
   `TabBar` (`fixed inset-x-0 bottom-0`, surface-card, padding [12,32,22,32],
   5 items con activo accent-primary, Write = círculo crayon 46 + shadow-crayon)
   y `MobileNav` (padding [12,16], menú 22 / logo crayon 26 + Playfair 19
   centrado absoluto / search 20 + avatar 30, regla wavy inferior) calcan
   PvN67 y ggg9M. Verificado en píxeles y en código.
2. **Desktop 1440 sin regresiones** → ✅. Capturas propias
   `review-f21-home-1440.png` y `review-f21-signin-1440.png` idénticas al
   cierre de f20/f8 (TopNav con links, hero con ilustraciones, featured 2 col,
   feed 3 col, newsletter, footer; auth con panel ilustración 620 + form 360).
   La suite E2E completa corre en ambos projects y está verde.
3. **E2E mobile-390 home → artículo → signin** → ✅. `e2e/mobile-core.spec.ts`
   corre SOLO en mobile-390 (`test.skip(({ isMobile }) => isMobile !== true)`)
   y cubre: MobileNav + TabBar visibles, feed 1 col por bounding boxes,
   tap en card → artículo (h1 = título de la card, back visible, MobileNav
   ausente en /post/*), tab Profile → redirect del middleware → /signin
   (heading, toggle aria-current, campos fluidos, sin scroll horizontal).
   Flujo de usuario real, no gotos artificiales.
4. **Verificación visual a 390px contra rqTYe/k2AKJQ/ksJo2/P9L6xs; init verde** → ✅
   (tabla abajo).

## Fidelidad visual

**APROBADA**

Comparación: refs Pencil (`<nodeId>.jpeg`) vs capturas de los implementers
(`impl-f21a-*`, `impl-f21b-*`) vs capturas PROPIAS sobre **build de
producción** (`next start`, sin badge de devtools): `review-f21-*-390.png`
(full page), `review-f21-*-390-vp.png` (viewport 390×844 @2x) y
`review-f21-{home,signin}-1440.png`.

| Frame (nodeId) | Captura propia | Veredicto |
|---|---|---|
| Mobile/Home `rqTYe` | `review-f21-home-390(-vp).png` | Fiel: MobileNav, pill kicker, título 34 centrado, sub, 2 CTAs, featured 1 col (imagen, pills, título, excerpt, byline sin CTA), tabs Latest/Popular/Following, feed 1 col, Show more, TabBar fija con Write crayon activo-Home |
| Mobile/Article `k2AKJQ` | `review-f21-article-390(-vp).png` | Fiel: M Article Bar (back 22 + bookmark/share/ellipsis), pill centrado, título 30 centrado, byline apilado (avatar sobre nombre/fecha), hero 220h radius-xl, body 16/1.7, tags, bio card apilada con Follow, More stories 1 col, TabBar |
| Sign In `ksJo2` | `review-f21-signin-390-vp.png` | Fiel: logo pequeño (30 + Playfair 22), plate 230×200 rot 2°, "Welcome back" 28, toggle full-width, campos 46h fluidos, Forgot a la derecha, Sign in full-width, divider "or", Google secondary; sin sub ni legal (como el frame) |
| Create Account `K06an` | `review-f21-signup-390-vp.png` | Fiel: plate 200×170 rot −2°, "Begin your story", toggle, 3 campos, Create account → Google directos (sin hint ni divider) |
| Reset `I9mwE` | `review-f21-reset-390-vp.png` | Fiel: plate, heading 26, sub 300w, campo, Send reset link, back con flecha |
| Check Email `YPutl` | `impl-f21b-check-email-390.png` (verificada contra la ref) | Fiel: orden logo → mark 64 → heading 26 → sub con email → plate → Resend 145w → back → legal 300w |
| New Password `B4FXp` | — | Sin captura (requiere sesión de recovery; sin ella la página muestra el estado honesto "link expirado" de f9). Clases mobile compartidas con el resto y cubiertas por unit tests. Aceptado |
| Mobile/Write `P9L6xs` | `review-f21-write-390-vp.png` | Fiel: barra X + Draft centrado real + Publish 102×42, título 30/1.2, body 16, dropzone 120h, M Toolbar fija (8 iconos 19px, surface-card, regla wavy, padding [12,24,26,24]); sin TabBar |
| Mobile Nav `PvN67` / Tab Bar `ggg9M` | dentro de home/article | Fieles (medidas verificadas también en código) |
| Home desktop / Sign In desktop | `review-f21-home-1440.png`, `review-f21-signin-1440.png` | **Sin regresión** |

Desviaciones aceptadas (todas documentadas por los implementers, criterio
"nada decorativo sin efecto" / textos ≠ composición):
- Status Bar iOS (9:41/wifi) no implementado — cromo del mockup.
- Menú hamburguesa funcional (el frame lo trae estático): menú accesible con
  paridad de navegación TopNav. Extensión razonable, precedente UserMenu f8.
- CTAs del hero "Start reading / Become a writer" (mockup dice "Write"):
  texto, no composición.
- Newsletter y Footer solo-desktop: los frames mobile cierran en feed+TabBar.
- Sin sesión, el slot avatar del MobileNav muestra `user-round` → /signin
  (el frame solo dibuja el estado con sesión).
- Clap solo-desktop (k2AKJQ no trae fila de iconos en byline): registrado
  para revisión en f22.
- Sidebar Story settings oculta con CSS en /write (inputs vivos, Publish
  manda visibility=public): fiel a P9L6xs, write.spec sigue desktop-only con
  razón honesta.

## Revisión de código

- **Arquitectura (4 capas)** ✅: `wavy-rule`/`crayon-circle`/`back-button`/
  `auth-plate`/`mobile-editor-toolbar` en `components/ui` (puros, sin
  fetching); `mobile-nav`/`tab-bar` en `components/layout` (reciben `user`
  del layout, no lo buscan — TabBar ni lo necesita: el middleware f8 cubre
  las rutas protegidas); cero `supabase-js` en componentes; el layout (main)
  sigue leyendo sesión server-side.
- **Tokens** ✅: cero hex fuera de `globals.css` (verificado por init.sh y
  por grep propio). Crayon/squiggle reutilizados, no copiados: WavyRule y
  CrayonCircle EXTRAÍDOS del TopNav (la convención "una sola vez" mejora con
  esta feature).
- **`'use client'` solo en hojas con interactividad real** ✅ (mobile-nav,
  tab-bar, back-button); auth-plate, wavy-rule, crayon-circle y
  mobile-editor-toolbar son Server Components.
- **Estrategia responsive** ✅: overrides `max-md:` + `md:hidden`, sin tocar
  clases desktop — riesgo de regresión mínimo y demostrado nulo.
- **Tests colocados** ✅: los 7 componentes nuevos tienen test al lado con
  asserts concretos (rutas, aria-current, clases de token, geometría crayon,
  regla wavy); 13 tests existentes actualizados. 522 unit verdes.
- **E2E** ✅: skip messages actualizados con razones honestas por spec
  (article/auth cubiertos por mobile-core; write/engagement por decisión de
  frame; resto "llega en la f22"). El test de credenciales malas de auth.spec
  ahora corre también en mobile. `mobile-core.spec.ts` documenta la trampa de
  Suspense (toBeVisible vs count).

## Checkpoints

- C1: [x] arnés completo, `./init.sh` exit 0.
- C2: [x] solo la 21 `in_progress`; current.md describe la sesión activa.
- C3: [x] capas respetadas, cero hex, sin supabase-js directo, sin
  console.log nuevos (el de `error.tsx` es observabilidad aprobada en f20),
  único lockfile pnpm, `ejemplo-harness-subagentes-main/` intacto.
- C4: [x] tests colocados, lint/typecheck limpios, E2E de la feature +
  `./init.sh --full` pasado por el reviewer, este veredicto visual.
- C5: [ ] pendiente de cierre de sesión (normal en este punto): falta la
  entrada de la f21 en `progress/history.md`, el `done` en feature_list.json
  y el commit (incluye los untracked legítimos: refs `*.jpeg`, capturas
  `impl-f21*`/`review-f21*`, informes y los 7 componentes nuevos; también
  `R13FeO.jpeg`/`iDUxR.jpeg` que quedaron sin commitear de la f20 — incluirlos).

## Hallazgos por severidad

**Bloqueantes:** ninguno.

**Mayores:** ninguno.

**Menores (no bloquean, anotar):**
1. `progress/design-refs/R13FeO.jpeg` e `iDUxR.jpeg` (refs de la f20) siguen
   sin trackear — incluir en el commit de cierre.
2. El clap queda inaccesible en mobile (decisión fiel a k2AKJQ, registrada
   en impl A §4): confirmar en f22 si se quiere exponer engagement en la
   barra mobile.
3. En mobile no se pueden elegir tags/cover-stats en /write (sidebar
   solo-desktop, fiel a P9L6xs): limitación honesta documentada; si algún
   acceptance futuro exige tags desde mobile, tocará un affordance nuevo.
4. B4FXp sin captura real (requiere flujo de recovery con email): cubierto
   por unit tests + reset-password.spec desktop. Aceptado como en f9.

## Cambios requeridos

Ninguno. El cierre (history.md, `done` en feature_list.json, commit) queda
para el flujo normal del leader/implementer.
