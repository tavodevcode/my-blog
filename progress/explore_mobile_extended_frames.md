# Explore: frames Mobile restantes (feature 22)

> Fuente: `my-blog.ui.lib.pen` leído por el leader vía MCP pencil (batch_get, readDepth 2).
> Refs visuales (1x, 390px): `progress/design-refs/<nodeId>.jpeg` para
> tC60Z, i0dk9h, xUDZJ, E4IT27, qadJm, Tyr47, XUkWY, fXa3U, tjxYs, Q2IWC.
> El Status Bar (bBqma) es cromo del mockup — NO se implementa.
> MNav (PvN67), TabBar (ggg9M), PostCard (W4saxa), botones (EyXGJ/jMLFa) ya están
> implementados en la f21 — aquí solo se reutilizan. El TabBar marca activo según
> pantalla (descendants overrides): Profile→user-round accent, Search→search accent,
> Library→bookmark accent, Settings→user-round accent; resto text-muted.

## Mobile / Author Profile `tC60Z`
MNav → **M Profile Header** (vertical, gap 12, padding [28,16,24,16], centrado): avatar ellipse 92×92 stroke crayon 2 + shadow-crayon, nombre heading 30, tagline body 14/1.55 centrado (300w), stats (gap 8), acciones (gap 12, padding-top 4) → **M Profile Tabs** (Stories/About/Saved, mismo patrón de tabs con subrayado que Home mobile, padding [0,16]) → **M Profile Feed** (vertical, gap 32, padding [24,16,28,16]): PostCards 1 col + "Show all" centrado → TabBar (user-round activo).

## Mobile / Topic `i0dk9h`
MNav → **M Topic Header** (vertical, gap 12, padding [28,16,20,16], centrado): crest 72×72 radius-xl rot −2° stroke crayon 1.5 shadow-crayon, kicker "TOPIC" caption 11/ls 1.5 muted, título heading 38, desc body 14/1.55 centrada (320w), stats caption 12 ("142 stories · 3.2k followers · 38 writers"), botón "Follow topic" (135w×42h), related pills (gap 8, padding-top 6) → **M Topic Feed** (gap 32, padding [16,16,28,16]): 3 PostCards 1 col + "More" centrado → TabBar.

## Mobile / Authors `xUDZJ`
MNav → **M Authors Header** (gap 10, padding [28,16,20,16], centrado): kicker "THE PEOPLE" 11/ls1.5, título heading 38, desc 14/1.55 (320w) → **M Authors List** (vertical, gap 20, padding [12,16,28,16]): cards de autor full-width (radius-xl, surface-card + paper-grain multiply, doble sombra suave, padding 18, fila con gap 14 — avatar + datos, como la versión desktop apilada) → **M Authors CTA** (padding [0,16,28,16]): card CTA (accent-secondary + paper-grain, stroke crayon 1.5, shadow-crayon, padding [24,20], vertical gap 10) → TabBar.

## Mobile / About `E4IT27`
MNav → **M About Hero** (gap 14, padding [28,16,24,16], centrado): kicker "ABOUT GUSBLOG", título heading 32/1.18 centrado, intro body 14/1.6 (330w), plate ilustración full-width 200h radius-xl rot −1.5° stroke crayon 1.5 shadow-crayon → **M Values** (gap 16, padding [8,16,24,16]): título "Our quiet terms" heading 22 + 3 value cards full-width (surface-card + grain, padding 16, fila gap 14) → **M Numbers** (space_between, padding [0,32,28,32]): 3 columnas numéricas (gap 2) → **M About CTA** (centrado, gap 12): "Pull up a chair" heading 22 + botón "Start writing" → TabBar.

## Mobile / Search Results `qadJm`
SIN MNav: **M Search Head** (vertical, gap 10, padding [12,16,16,16]): campo búsqueda full-width 46h radius-full fill blanco padding [0,18] + contador caption 12 muted ("8 stories · 2 authors · 1 topic") → **M Search Body** (gap 24, padding [8,16,28,16]): label "STORIES" caption 11/ls1, PostCards full-width, label "AUTHORS", card resultado autor (surface-card + grain, padding [14,16], gap 12) → TabBar (search activo).

## Mobile / Search Empty `Tyr47` (height 880)
**ME Head** (padding [12,16,8,16]): campo búsqueda full-width → **ME Body** (vertical centrado justify center, gap 14, height fill, padding [0,16]): ilustración 240×220 radius-xl rot +1.5° stroke crayon shadow-crayon, "We looked everywhere" heading 24, texto 14/1.55 (300w), sugerencias pills (gap 8), botón "Write it yourself" (170w×42h) → TabBar (search activo).

## Mobile / Library `XUkWY`
MNav → **ML Header** (gap 6, padding [24,16,16,16], alineado izq): "Your library" heading 32 + sub caption 12 muted → **ML Tabs** (Saved/History/Highlights, padding [0,16]) → **ML Feed** (gap 32, padding [20,16,28,16]): PostCards 1 col (meta "Saved 2 days ago") + hint centrado (gap 8) → TabBar (bookmark activo).

## Mobile / Dashboard `fXa3U`
MNav → **MD Header** (gap 10, padding [24,16,16,16]): "Your stories" heading 32 + saludo body 13/1.5 → **MD Stats** (fila, gap 12, padding [0,16,20,16]): 3 stat cards (surface-card + grain, padding [14,12], vertical gap 2, centradas) → **MD List** (padding [0,16,20,16]): card lista de stories (surface-card + grain, padding [6,0] — filas internas como desktop apiladas) → **MD CTA** (centrado, padding [4,16,28,16]): botón "Write a new story" 186w → TabBar.

## Mobile / Settings `tjxYs`
MNav → **MSet Header** (gap 4, padding [24,16,16,16]): "Settings" heading 32 + "Your corner, your rules." body 13 → **MSet Profile Card** (padding [20,16]): card formulario (surface-card + grain, padding [24,20], gap 18 — campos del form de perfil apilados) → **MSet Menu** (vertical, gap 4, padding [0,16,28,16]): 4 filas menú (Account/Notifications/Newsletter/Sign out, radius-lg, gap 12, padding [14,16]) → TabBar (user-round activo).

## Mobile / 404 `Q2IWC` (height 880)
MNav → **M 404 Body** (vertical centrado justify center, height fill, gap 14, padding [0,16]): ilustración 280×240 radius-xl rot −2° stroke crayon shadow-crayon (imagen `images/generated-1781143385295.png` ya en public/images), kicker "ERROR 404" caption 12/ls2 accent-primary, "This page wandered off" heading 28, texto 14/1.55 (300w), acciones (gap 12, padding-top 6 — los mismos botones del 404 desktop).

## Notas
- Todas las pantallas: fill `$surface-primary`, ancho 390, padding lateral 16.
- Patrón de tabs con subrayado (Home f21) se repite en Profile y Library.
- Las cards "paper-grain multiply + doble sombra suave" ya existen en los componentes desktop equivalentes (authors directory, dashboard, settings) — reutilizar su implementación.
- Search mobile NO lleva MNav (la cabecera es el propio campo de búsqueda); 404 SÍ lleva MNav; Search Empty tampoco lleva MNav (solo el campo).
- 404 mobile NO lleva TabBar en el frame Q2IWC… verificar contra la ref: el frame no incluye ref ggg9M (correcto, no hay TabBar en 404).
