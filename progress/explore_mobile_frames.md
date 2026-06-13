# Explore: frames Mobile (feature 21)

> Fuente: `my-blog.ui.lib.pen` leído por el leader vía MCP pencil (batch_get).
> Refs visuales exportadas: `progress/design-refs/<nodeId>.jpeg` para
> GjCKZ, PvN67 (2x), ggg9M (2x), rqTYe, k2AKJQ, ksJo2, K06an, I9mwE, YPutl, B4FXp, P9L6xs (1x).
> Todas las pantallas son de 390px de ancho. El Status Bar (`bBqma`) es cromo de
> iOS del mockup — NO se implementa en la web app.

## Componentes (frame Mobile Components `GjCKZ`)

### Mobile Nav `PvN67` (reusable, 390w)
- Frame horizontal, `justify space_between`, `align center`, padding `[12,16]`, fill `$surface-primary`.
- Izquierda: icono lucide `menu` 22×22 fill `$text-primary`.
- Centro (logo, gap 8): círculo 26×26 fill `$accent-primary` stroke `#5B4636` 1.3 con icono lucide `feather` 13×13 blanco + texto "gusblog" `$font-heading` 19px weight 700 `$text-primary`.
- Derecha (gap 14): icono `search` 20×20 `$text-secondary` + Avatar (ref `fT0hS`) 30×30 stroke `#5B4636` 1.3.
- Regla inferior: línea dibujada a mano (path) stroke `$border-subtle` 1.2, ancho completo, en y=52 (borde inferior). En web: usar el mismo tratamiento de borde inferior que use el TopNav desktop existente.

### Tab Bar `ggg9M` (reusable, 390w)
- Frame horizontal `space_between`, `align center`, padding `[12,32,22,32]` (extra bottom ≈ safe area), fill `$surface-card`.
- Regla superior path stroke `$border-subtle` 1.2.
- 5 items: `house` 23×23 (activo: fill `$accent-primary`), `search` 23×23 `$text-muted`, botón central Write: círculo 46×46 fill `$accent-primary` stroke `#5B4636` 1.5 sombra `#5B463652` offset(2,3) con icono `feather` 20×20 blanco, `bookmark` 23×23 `$text-muted`, `user-round` 23×23 `$text-muted`.
- Item activo según ruta (Home activo en el frame de Home).

### Status Bar `bBqma`
- Solo decoración del mockup (9:41, signal/wifi/battery). **No implementar.**

## Pantallas (390px)

### Mobile / Home `rqTYe`
Layout vertical, fill `$surface-primary`: Status(skip) → MNav (PvN67) → secciones:
- **M Hero** (vertical, gap 16, padding [32,16,28,16], centrado): kicker pill (radius-full, fill `$accent-secondary`, padding [5,14]) + título "Stories worth slowing down for" heading 34/1.15 centrado + sub `$text-secondary` body 14/1.6 centrado (300w) + acciones (gap 12 — botones como desktop hero).
- **M Featured** (padding [0,16,28,16]): card destacada (radius-xl, fill `$surface-card` + textura `images/paper-grain.png` multiply, doble sombra suave) — versión 1-columna de la featured desktop.
- **M Tabs** (padding [0,16]): Latest / Popular / Following, cada tab con padding-right 20, gap 8 (subrayado activo), + regla que llena el resto.
- **M Feed** (vertical, gap 32, padding [24,16,28,16]): Post Cards (ref `W4saxa` = el mismo PostCard, ancho fill) + "Load More" centrado.
- **M TabBar** (ggg9M) fijo abajo.

### Mobile / Article `k2AKJQ`
Status(skip) → **M Article Bar** (horizontal space_between, padding [12,16]): back `arrow-left` 22 + acciones derecha (gap 16) → **M Article Body** (vertical, gap 18, padding [16,16,32,16]):
- Tag pill (ref n2Hj0) centrado, título heading 30/1.18 centrado, byline (gap 10), hero image 220h radius-xl doble sombra, párrafos body 16/1.7 `$text-secondary`, pull quote (gap 16, padding [4,0]), subheading 23/1.25, footer artículo (gap 20, padding-top 8 — engagement como desktop).
- M TabBar abajo.

### Auth (5 pantallas, height 880, body vertical gap 16 padding [16,16,24,16], centrado)
Patrón común: logo pequeño (gap 8) + ilustración "plate" (radius-xl, stroke `#5B4636` 1.5, sombra `#5B463652` offset(2,3), rotación ±2°, imagen `images/generated-1781140858526.png`) + heading + campos full-width 358 (radius-full, fill blanco, h 46, padding [0,18], gap 10) + botones (refs EyXGJ/jMLFa a 358w, h 42).

- **Sign In `ksJo2`**: plate 230×200 rot 2°, "Welcome back" 28, toggle Sign in/Create (pill 358×44, fill `$surface-card`, padding 4), email + password, fila "Forgot" (justify end), botón "Sign in", divider (gap 12), "Continue with Google" (secondary).
- **Create Account `K06an`**: plate 200×170 rot −2°, "Begin your story" 28, toggle, 3 campos (nombre "What should we call you?", email, "Create a password"), botón "Create account", "Sign up with Google".
- **Reset Password `I9mwE`**: plate 230×200 rot 2°, "Reset your password" 26, sub 14/1.55 (300w), campo email, botón "Send reset link", link back (gap 6).
- **Check Your Email `YPutl`**: logo, mark 64×64, "Check your inbox" 26, sub con email, plate 230×200 rot −2°, botón "Resend email" (145w), back, legal caption 11/1.5 `$text-muted` (300w).
- **New Password `B4FXp`**: plate rot 2°, "Choose a new password" 26, sub 14, 2 campos password, hint (gap 6), botón "Save new password", legal caption.

### Mobile / Write `P9L6xs` (height 880)
- **M Write Bar** (space_between, padding [12,16]): `x` 22 cerrar + "Draft saved" (gap 5) + botón "Publish" (EyXGJ, 102w 42h).
- **M Write Body** (vertical, gap 18, padding 20, fill_container height): título editable heading 30/1.2, párrafo body 16/1.7, línea de cursor, dropzone (radius-xl, fill `$surface-card`, stroke `$border-subtle` 1.5, 120h, centrado, gap 8).
- **M Toolbar** abajo (space_between, padding [12,24,26,24], fill `$surface-card`, regla superior): iconos 19×19 `$text-secondary`: bold, italic, underline, link, quote, list, image, code.
- Sin TabBar (pantalla de edición a pantalla completa).

## Notas de implementación
- Los tokens `$xxx` mapean a las CSS vars ya existentes en `globals.css` (mismos nombres). Los strokes `#5B4636` / sombra `#5B463652` ya existen como tokens/utilidades del estilo hand-drawn usado en desktop — reutilizar lo que usen los componentes desktop equivalentes (no introducir hex nuevos fuera de globals.css).
- `ref W4saxa` (Post Card), `EyXGJ`/`jMLFa` (botones), `n2Hj0` (Tag Pill), `fT0hS` (Avatar) = los mismos componentes ya implementados; en mobile solo cambian tamaños/anchos.
- Breakpoint: <768px según feature; frames diseñados a 390px.
