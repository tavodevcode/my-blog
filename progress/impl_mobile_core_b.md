# Implementación f21 — sub-tarea B (mobile_core: Auth ×5 + Write + e2e mobile)

> Implementer B. Alcance: las 5 pantallas auth (ksJo2/K06an/I9mwE/YPutl/B4FXp)
> y Write (P9L6xs) a <768px, más el spec `e2e/mobile-core.spec.ts`
> (home → artículo → signin, solo project mobile-390). Misma estrategia que
> la sub-tarea A: overrides `max-md:` sobre el desktop existente + piezas
> mobile `md:hidden`. Nada de A se ha tocado ni deshecho.

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/components/ui/auth-plate.tsx` (+test) | Plate ilustración mobile de las auth: radius-xl, stroke crayon 1.5, shadow-crayon, rot ±2°, misma imagen que el panel desktop; `md:hidden`. Tamaño por props (230×200 / 200×170 según frame) |
| `src/components/ui/mobile-editor-toolbar.tsx` (+test) | M Toolbar de P9L6xs: barra inferior FIJA `md:hidden`, surface-card + WavyRule superior, padding [12,24,26,24], 8 iconos 19px text-secondary en space-between. Decorativa (aria-hidden), misma decisión que el EditorToolbar de la f10 |
| `e2e/mobile-core.spec.ts` | Flujo de acceptance "E2E mobile-390: home → artículo → signin". Filtrado por project con `test.skip(({ isMobile }) => isMobile !== true)` (Pixel 7 es el único project con isMobile) |

## Archivos modificados

### Auth (5 pantallas, desktop ≥768 intacto)

- `auth-illustration-panel.tsx` — aside `max-md:hidden` (la ilustración mobile
  es el AuthPlate dentro del form).
- `auth-form-panel.tsx` — section con body mobile de los frames
  (`max-md:justify-start max-md:gap-4 max-md:px-4 max-md:pt-4 max-md:pb-6` =
  gap 16, padding [16,16,24,16]); logo pequeño (círculo 30, Playfair 22);
  props nuevas: `mobileHeadingSize` (28 ksJo2/K06an, 26 resto, vía Record de
  clases literales), `legalOnMobile` (la legal solo se ve <768px en
  YPutl/B4FXp, a 300w) y `mobileDivider` (ksJo2 dibuja el "or", K06an no);
  subheading `max-md:hidden` cuando hay toggle (los frames con toggle no lo
  muestran) y `max-md:max-w-[300px]` cuando no; toggle/divider/Google
  `max-md:w-full`.
- `auth-text-field.tsx` — `max-md:w-full`: el campo 360 pasa a fluido
  (358 = 390 − 16×2), resolviendo el ajuste pedido sin tocar desktop.
- `signin-form / signup-form / reset-password-form / new-password-form /
  resend-email-form / recovery-link-expired` — `max-md:w-full` en forms,
  campos, filas, error pills y botones 360→fluido. El botón Resend sigue a
  145w (frame YPutl). Hint row del signup `max-md:hidden` (K06an no lo dibuja).
- Pages `(auth)/*`: cada una pasa su `AuthPlate` (signin 230×200 rot 2,
  signup 200×170 rot −2 + `mobileDivider={false}`, reset 230×200 rot 2 +
  heading 26, new-password 230×200 rot 2 + heading 26 + `legalOnMobile`) vía
  el slot `badge`; check-email mantiene el Mail Mark como badge y mete el
  plate (230×200 rot −2) como primer child, entre el sub y el resend, como
  ordena YPutl.

### Write (P9L6xs)

- `write-editor.tsx` — Editor Bar = M Write Bar en mobile: X cerrar
  (`Link` a `/`, `hidden max-md:flex`), logo/Save draft/avatar
  `max-md:hidden`, badge Draft centrado real (absolute, como el logo del
  MobileNav), Publish ya medía 102×42 como el frame; regla bajo la barra
  `max-md:hidden` (el frame no la dibuja). Cuerpo: columna `max-md:w-full`
  gap 18 padding 20 + `pb-28` para la toolbar fija; título
  `max-md:text-[30px]/1.2`, cuerpo `max-md:text-base` (16/1.7). Sidebar
  Story settings `max-md:hidden` (decisión abajo). `<MobileEditorToolbar />`
  al final del form.
- `editor-toolbar.tsx` — prop `className` (recibe `max-md:hidden` desde
  /write; el crayon/pill no se duplica).
- `cover-image-picker.tsx` — dropzone y preview `max-md:h-[120px]` (120h del
  frame), gap 2 en mobile.

### E2E

- `e2e/mobile-core.spec.ts` (nuevo): home (MobileNav + TabBar visibles, feed
  1 col verificado por bounding boxes apiladas, sin scroll horizontal) → tap
  en card → article (h1 = título de la card, back "Go back" visible,
  MobileNav ausente en /post/*) → tab Profile (/settings redirige sin sesión
  por el middleware f8) → /signin (heading, toggle con aria-current, campos
  fluidos >280px, submit, sin scroll horizontal). Nota técnica: las cards se
  esperan con `toBeVisible()` y no con `count()` — con streaming/Suspense
  existen en el DOM ocultas mientras el fallback "Loading stories…" está
  activo (falló así en la primera ejecución y quedó documentado en el spec).
- `e2e/auth.spec.ts` — el test de credenciales malas ahora corre en AMBOS
  projects (solo toca /signin, ya responsive). El flujo signup→signout→signin
  sigue desktop-only: sus asserts son del TopNav (y 'Sign in' exact chocaría
  en strict mode con el icono homónimo del MobileNav).
- Mensajes de skip estancados ("llega en la f21") actualizados con la razón
  honesta actual en: article (cubierto por mobile-core.spec), reset-password
  (asserts del nav desktop), write (usa la sidebar solo-desktop), engagement
  (clap solo-desktop, decisión f21A), settings/dashboard/library/author
  (responsive de esas pantallas llega en la f22).

### Tests unitarios actualizados

`auth-form-panel.test.tsx` (+3: mobile ksJo2, mobileDivider K06an,
mobileHeadingSize+legalOnMobile YPutl/B4FXp), `auth-illustration-panel.test.tsx`
(+1 solo-desktop), `auth-text-field.test.tsx` (+1 fluido), `editor-toolbar.test.tsx`
(+1 className), `cover-image-picker.test.tsx` (+1 120h), `write-editor.test.tsx`
(+3: M Write Bar, M Toolbar, sidebar oculta con inputs vivos).

## Decisiones de diseño (registradas)

1. **Plate vía slot `badge`**: en 4 pantallas el plate va exactamente entre
   logo y heading = el slot `badge` existente; sin prop nueva. Check-email
   usa badge para el Mail Mark y el plate como primer child (orden de YPutl).
2. **X de cerrar → `/`**: el frame solo dibuja "x". `router.back()` podría
   salir del sitio si se entra directo a /write; Link a `/` es determinista.
3. **Sidebar Story settings solo-desktop**: P9L6xs no la dibuja. Se oculta
   con CSS (no se desmonta): los inputs siguen en el form y Publish manda
   `visibility=public` igual. Consecuencia honesta: en mobile no se pueden
   elegir tags/cover-stats — fiel al frame; por eso write.spec sigue
   desktop-only (usa el topic picker).
4. **M Toolbar decorativa**: mismos 8 iconos y la misma decisión de la f10
   (sin botones muertos clickeables); space-between sin separadores como el
   frame.
5. **Subheading/hint/divider/legal por frame**: los frames mobile recortan
   piezas que el desktop sí tiene (sub de signin/signup, hint del signup,
   divider del signup, legal de signin/signup/reset). Se ocultan solo <768px
   vía props explícitas — el desktop no cambia ni un píxel.
6. **El e2e llega a /signin por la TabBar** (tab Profile → /settings →
   redirect del middleware sin sesión): es un flujo real de usuario mobile,
   no un goto artificial.

## Verificación

- `./init.sh` → **verde** (lint, typecheck, 103 files / 522 tests unitarios,
  cero hex fuera de globals.css).
- `pnpm db:reset` previo y `./init.sh --full` → **verde completo**: Supabase
  arriba, integración verde, build OK, **E2E 48 passed / 20 skipped / 0
  failed en ambos projects** (desktop-1440 y mobile-390). Antes de B eran
  46/20: +1 mobile-core (mobile) y +1 auth credenciales-malas (mobile);
  mobile-core se salta en desktop por diseño.
- Sin scroll horizontal a 390px en /, /post/*, /signin (asserts programáticos
  del spec).

## Evidencia visual (en progress/design-refs/)

| Captura real | Referencia Pencil | Veredicto |
|---|---|---|
| `impl-f21b-signin-390.png` | `ksJo2.jpeg` | Fiel: logo pequeño, plate 230×200 rot 2°, "Welcome back" 28, toggle 358×44, email+password 46h fluidos, Forgot a la derecha, Sign in full-width, divider "or", Google secondary; sin legal |
| `impl-f21b-signup-390.png` | `K06an.jpeg` | Fiel (tras 2.ª iteración): plate 200×170 rot −2°, "Begin your story", toggle, 3 campos, Create account → Sign up with Google directos (sin hint ni divider, como el frame) |
| `impl-f21b-reset-390.png` | `I9mwE.jpeg` | Fiel: plate, "Reset your password" 26, sub 300w, campo email, Send reset link, back con flecha; sin legal |
| `impl-f21b-check-email-390.png` | `YPutl.jpeg` | Fiel: mark 64, "Check your inbox" 26, sub con email real, plate entre sub y Resend email 145w, back, legal 300w. Plate medido por DOM: 236.8×207.9 (= 230×200 + bounding de la rotación), idéntico al de signin |
| `impl-f21b-write-390.png` | `P9L6xs.jpeg` | Fiel: barra X + Draft centrado + Publish 102w, título 30/1.2, párrafos 16/1.7, dropzone 120h, toolbar inferior fija con 8 iconos 19px sobre surface-card y regla superior; sin TabBar |
| `impl-f21b-signin-1440.png` | frame WLzu1 (desktop) | **Sin regresión**: panel ilustración 620 + form 360 idénticos al cierre de la f8 |

B4FXp (/new-password) no tiene captura: sin sesión de recovery la página
muestra el estado honesto "link expirado" (f9). Sus clases mobile son las
mismas compartidas (campos/botón fluidos, heading 26, legal visible) y están
cubiertas por unit tests; el flujo real lo verifica reset-password.spec en
desktop.

Nota: el círculo "N" abajo-izquierda en las capturas 390 es el badge de
devtools de Next (solo `pnpm dev`), no parte de la UI.

## Estado

Sub-tarea B completa → la feature 21 queda lista para review (sigue
`in_progress`; el `done` lo decide el reviewer sobre A+B).
