# Implementación f22 — sub-tarea A (mobile_extended: pantallas públicas)

> Implementer A. Alcance: adaptación <768px de Author Profile (tC60Z),
> Topic (i0dk9h), Authors (xUDZJ), About (E4IT27) y Search results+empty
> (qadJm/Tyr47). Library/Dashboard/Settings/404 y el e2e de scroll global
> quedan para la sub-tarea B. Misma estrategia que la f21: overrides
> `max-md:` sobre el desktop existente + piezas mobile `md:hidden`/
> `max-md:hidden` — desktop 1440 sin cambios de clase efectivos.

## Archivos modificados

### Chrome compartido

- `src/components/layout/tab-bar.tsx` (+test) — `TabItem.activePrefixes`:
  el item Profile (user-round) se activa también en `/author/*` (el frame
  tC60Z lo marca activo en el Author Profile). Search (`/search`) y Library
  (`/library`) ya activaban por prefijo de href.
- `src/components/layout/mobile-nav.tsx` (+test) — devuelve `null` en
  `/search`: los frames qadJm/Tyr47 NO llevan MNav (la cabecera mobile es el
  propio campo de búsqueda; la navegación inferior la cubre el TabBar).
- `src/components/ui/avatar.tsx` (+test) — prop nueva `sizeMobile`: el
  diámetro pasa por CSS vars + clases estáticas
  (`h-[var(--avatar-size)] … max-md:h-[var(--avatar-size-m)]`) en vez del
  inline style (que ganaría siempre al override `max-md:`). Sin `sizeMobile`
  el comportamiento es EXACTAMENTE el anterior (inline width/height).

### Author Profile (tC60Z)

- `author-profile-header.tsx` (+2 tests) — padding [28,16,24,16], gap 12,
  avatar 92 (vía `sizeMobile`), nombre 30, tagline 14/1.55 a 300w, stats
  gap 8, acciones gap 12. Sparkles `max-md:hidden` (sus posiciones absolutas
  420/990px desbordarían el viewport 390 → scroll horizontal).
- `profile-content.tsx` — tabs y feed con px-4; feed pt-6/pb-7.
- `author-stories-grid.tsx` — `max-md:grid-cols-1 max-md:gap-y-8` (el
  "Show all N stories" centrado ya existía).
- `author-about-card.tsx` — `max-md:hidden`: el frame mobile cierra el
  perfil en el feed (la pestaña About del diseño cubre esa info).
- `profile-skeleton.tsx` — misma geometría mobile (avatar 92, 1 col, sin
  about card, anchos fijos → max-w-full).

### Topic (i0dk9h)

- `topic-header.tsx` — padding [28,16,20,16], gap 12, crest 72 rot −2°,
  kicker 11/ls1.5, título 38, desc 14/1.55 a 320w, stats 12, Follow topic
  135×42; Share y el label RELATED `max-md:hidden` (el frame solo dibuja
  Follow topic y las pills); pills con wrap centrado gap 8.
- `topic-content.tsx` — featured section y TopicTabs solo-desktop
  (ocultos con CSS, no desmontados: los asserts de DOM siguen vivos), feed
  px-4/pt-4/pb-7 y 1 col vía FeedGrid (ya responsive de la f21).
- `topic-skeleton.tsx` — crest 72, 1 col, anchos fijos → max-w-full.

### Authors (xUDZJ)

- `authors/page.tsx` — header [28,16,20,16] (kicker 11, título 38, desc
  14/1.55 a 320w, línea de stats `max-md:hidden`: el frame no la dibuja),
  lista 1 col gap 20 px-4, CTA card padding [24,20] gap 10 sin el sub de
  marketing (`max-md:hidden`).
- `author-directory-card.tsx` (+test) — en mobile la card centrada pasa a
  FILA full-width: avatar 62 (sizeMobile) + columna nombre 18/bio 1 línea/
  stats + ChevronRight 18 (`hidden max-md:block`, decorativo: la acción
  sigue siendo el stretched link del nombre); Follow `max-md:hidden`.
  Reestructura: nombre/bio/stats envueltos en un div (desktop visualmente
  idéntico: mismos gaps/centrados).

### About (E4IT27)

- `about/page.tsx` — hero [28,16,24,16] gap 14 (kicker 11, título 32/1.18,
  intro 14/1.6 a 330w, plate full-width 200h rot −1.5°); values 1 col con
  cards en fila (mark izquierda + título 17/texto 13, padding 16, gap 14;
  título/texto envueltos en div — desktop idéntico); numbers compactos
  (padding [0,32,28,32], cifra 30, label 11); CTA "Pull up a chair" 22 con
  solo Start writing (Read stories `max-md:hidden`, el frame lo recorta).

### Search (qadJm + Tyr47)

- `search/page.tsx` — head [12,16,16,16] gap 10 con contador 12; body
  gap 24 padding [8,16,28,16]; labels STORIES/AUTHORS/TOPICS 11/ls1;
  empty state centrado verticalmente (main `max-md:flex min-h-full
  flex-col` + section `flex-1 justify-center`, como el frame Tyr47 de 880h).
- `search-field.tsx` — full-width 46h padding [0,18] en mobile.
- `search-empty-state.tsx` — ilustración 240×220 rot +1.5°, título 24,
  texto 14/1.55 a 300w, gap 14, Write it yourself 170×42; Browse topics
  `max-md:hidden` (el frame lo recorta).
- `author-result-card.tsx` (+test) — full-width, padding [14,16], gap 12,
  ChevronRight decorativo `max-md:block`; Follow `max-md:hidden`.

### E2E (los 5 specs corren ahora en AMBOS projects)

- `author.spec.ts` — skip f22 eliminado; About Card → branch honesto
  (`toBeHidden()` en mobile, visible+Joined en desktop); Follow/Message del
  header se asserta en ambos.
- `topic.spec.ts` — skips eliminados; featured/tabs → branch (hidden en
  mobile, visibles en desktop) con el href de 'esquinas' assertado sobre el
  DOM en ambos; Share por locator de title (getByRole excluye ocultos).
- `authors.spec.ts` — skip de archivo eliminado; navegación por el menú del
  MobileNav en mobile; stats del header `toBeHidden()` en mobile; Follow
  por locator de title.
- `about.spec.ts` — skip eliminado; navegación por MobileNav; aria-current
  assertado en el menuitem (mobile) o el nav link (desktop); Read stories
  `toBeHidden()` en mobile.
- `search.spec.ts` — skip de archivo eliminado; entrada por el icono search
  del MobileNav en mobile; Browse topics `toBeHidden()` en mobile; el resto
  (ilike, empty, clear) corre idéntico en ambos.

## Decisiones de diseño (registradas)

1. **Featured y tabs del Topic ocultos con CSS, no desmontados**: fidelidad
   al frame i0dk9h sin bifurcar el server component; los asserts de DOM
   (href del featured, no-duplicado) siguen siendo válidos en ambos projects.
2. **Chevrons decorativos** (`aria-hidden`) en las filas de Authors/Search:
   afordancia visual del frame; la navegación real sigue siendo el stretched
   link del nombre (patrón f14). Sin handlers muertos.
3. **Avatar responsive vía CSS vars opt-in**: cero cambios para los ~12
   call-sites existentes; solo los 2 que lo piden (profile header 116→92,
   directory card 76→62) activan el modo responsive.
4. **Sparkles del profile header solo-desktop**: posiciones absolutas del
   diseño desktop (420/990px) fuera del viewport 390 → habrían causado el
   scroll horizontal que la f22 prohíbe.
5. **Stats line de Authors y sub del CTA ocultos en mobile**: el frame xUDZJ
   no los dibuja; se ocultan con CSS y el e2e los asserta `toBeHidden()`.
6. **Search sin MobileNav**: condición por pathname en el propio MobileNav
   (mismo mecanismo que `/post/*` de la f21), sin tocar el layout.
7. **TabBar user-round activo en /author/***: los frames marcan "perfil"
   como sección activa en el Author Profile; mapeo por `activePrefixes`
   extensible (la sub-tarea B no necesita tocar nada: /library y /settings
   ya activaban por href).

## Verificación

- `./init.sh` → **verde** (lint, typecheck, cero hex fuera de globals.css,
  **103 files / 529 tests** unitarios; eran 522 → +7 de esta sub-tarea).
- `pnpm exec playwright test` con los 5 specs (author/topic/authors/about/
  search) → **26 passed / 0 failed en ambos projects** (desktop-1440 y
  mobile-390), sin ningún skip restante en esos 5 specs.
- **Suite e2e completa** en ambos projects → **57 passed / 11 skipped / 0
  failed** (antes de A: 48/20 — los 9 tests des-skipeados de estas pantallas
  ahora corren y pasan en mobile-390).
- **Sin scroll horizontal a 390px** en las 6 rutas, verificado
  programáticamente (`scrollWidth === clientWidth === 390` en
  /author/mayalinde, /topic/essays, /authors, /about, /search?q=ma y
  /search?q=porcupines+in+love).

## Evidencia visual (en progress/design-refs/)

| Captura real (390, fullPage) | Referencia Pencil | Veredicto |
|---|---|---|
| `impl-f22a-author-390.png` | `tC60Z.jpeg` | Fiel: MNav, avatar 92 crayon centrado, nombre 30, tagline, stats, Follow+Message, tabs Stories/About/Saved con subrayado, feed 1 col, "Show all N stories", TabBar (user-round activo) |
| `impl-f22a-topic-390.png` | `i0dk9h.jpeg` | Fiel: crest 72 rot −2°, kicker TOPIC, título 38, desc, stats, Follow topic, pills related sin label, feed 1 col directo (sin featured/tabs), Show more, TabBar |
| `impl-f22a-authors-390.png` | `xUDZJ.jpeg` | Fiel: kicker/título 38/desc sin stats, filas avatar+datos+chevron full-width, CTA accent-secondary título+botón |
| `impl-f22a-about-390.png` | `E4IT27.jpeg` | Fiel: kicker, título 32 dos líneas, intro, plate full-width 200h rot −1.5°, values en filas, numbers 3 col compactos, Pull up a chair + Start writing solo |
| `impl-f22a-search-390.png` | `qadJm.jpeg` | Fiel: SIN MNav, campo full-width 46h + contador, STORIES 1 col, AUTHORS con filas chevron, TabBar (search activo) |
| `impl-f22a-search-empty-390.png` | `Tyr47.jpeg` | Fiel: campo + "Nothing matches…", ilustración 240×220 rot +1.5° centrada verticalmente, "We looked everywhere" 24, texto, TRY pills, Write it yourself, TabBar (search activo) |
| `impl-f22a-{topic,authors,author,search}-1440.png` | frames desktop G1iXn/J27HlC/n48PY/LA8cn | **Sin regresión**: featured+tabs+3 col en topic, grid 3 col con Follow en authors, sparkles/about card en author, card 560 con Follow en search |

Notas de las capturas: la barra que aparece "flotando" a mitad de las
capturas 390 fullPage es el TabBar fijo pintado al fondo del primer viewport
(artefacto conocido de fullPage con elementos fixed, igual que en la f21);
el círculo "N" es el badge de devtools de Next (solo `pnpm dev`).

## Estado

Sub-tarea A completa. Pendiente para B: Library (XUkWY), Dashboard (fXa3U),
Settings (tjxYs), 404 (Q2IWC) y el e2e de no-scroll-horizontal global. La
feature 22 sigue `in_progress`; el `done` lo decide el reviewer sobre A+B.
