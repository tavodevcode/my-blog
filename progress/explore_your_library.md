# Explore — Your Library (feature 17: your_library)

> Verificado por el leader el 2026-06-12 con `mcp pencil batch_get`
> (readDepth 7) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/N5LvLh.jpeg` son la fuente de verdad.

## Frame Your Library — `N5LvLh` (1440, vertical, surface-primary)

Nav (sin link activo) → Header → Tabs → Grid → Footer global. Ruta
PROTEGIDA `/library` (el middleware de la f8 ya redirige a /signin).

### Library Header — vertical, gap 12, alineado a la IZQUIERDA, padding [52,120,32,120]

- "Your library" Playfair 44/700.
- "Stories you bookmarked to read slowly, later, with tea." Inter 15
  `$text-secondary`.

### Library Tabs — padding [0,120]

"Saved stories" activo (Geist 14/600 + underline 2px accent 92w) +
"Reading history" y "Highlights" muted + rule fill — **presentacionales**
(patrón f6/f12; texto plano, sin interacción falsa).

### Library Grid — vertical, gap 24, padding [36,120,72,120]

1. **Saved Count** Geist 13 muted: "N stories saved · about M minutes of
   reading" — REAL (count de bookmarks del usuario + suma de reading
   times con la util de la f6; singular/plural correctos).
2. Grid 3-col gap 40 de PostCards de los posts guardados. ⚠️ La meta de
   estas cards sustituye "fecha · min read" por **"Saved {relativo}"**
   ("Saved 2 days ago" / "Saved last week" / "Saved May 28"): util pura
   de fecha relativa (hoy/ayer/N days ago/last week/“Mmm D” como
   fallback) CON test unit; el PostCard necesita aceptar esa meta
   alternativa por prop (extensión, no duplicado).
3. **Library Hint** (gap 8, padding-top 16): icono lucide `bookmark` 14
   `$accent-primary` + "Tap the bookmark on any story to add it here."
   Geist 13 muted.

### Estado vacío (acceptance: "sin bookmarks muestra el estado vacío del diseño")

El .pen NO trae frame vacío de Library — el lenguaje del diseño para
vacío es el hint. **Decisión:** sin bookmarks → header + tabs + texto
"No stories saved yet" (Geist 13 muted, en lugar del count) + el Library
Hint como bloque guía. Sin ilustraciones inventadas.

## Datos

- Query patrón f5 (+ int test): bookmarks del usuario con el post resumen
  (POST_SUMMARY) + `bookmarks.created_at` (saved_at), orden saved_at
  desc. Solo posts published. Reutiliza lo que ya exista de la f11
  (`get-bookmarked-post-ids` etc.) si encaja.
- El bookmark toggle de las cards en /library debe funcionar (quitar un
  bookmark lo saca de la lista tras revalidate — coherente con f11).

## Tests / E2E

- RTL: header, tabs, count singular/plural, meta "Saved …", estado vacío.
- Unit: util de fecha relativa.
- E2E `e2e/library.spec.ts` (acceptance): usuario e2e nuevo → /library
  vacía (estado vacío visible) → bookmark desde un artículo (f11) →
  /library muestra la card → quitar bookmark → vuelve el estado vacío.
  Anónimo en /library → redirect /signin. Re-ejecutable.

## Protocolo de fidelidad visual

1. Implementer: compara contra `N5LvLh.jpeg` → `progress/impl_your_library.md`.
2. Reviewer: captura `/library` logueado con bookmarks (full-page 1440,
   `review-f17-library.png`; PORT=3001 — NO toques el dev del usuario en
   :3000) y compara. `./init.sh` y `--full` verdes.
3. Leader: comparación final vía pencil contra N5LvLh.
