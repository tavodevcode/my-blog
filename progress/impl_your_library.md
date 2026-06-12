# Implementación — Feature 17 `your_library` (/library, frame N5LvLh)

> Implementer, 2026-06-12. Fuente de verdad de diseño:
> `progress/explore_your_library.md` + `progress/design-refs/N5LvLh.jpeg`
> (sin MCP pencil en esta sesión).

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/lib/saved-date.ts` (+ `.test.ts`) | Util pura `formatSavedLabel`: "Saved today / yesterday / N days ago / last week / Mmm D" sobre `bookmarks.created_at`. Días de calendario en UTC (convención de `format-date.ts`); `now` inyectable para tests; fecha futura no rompe ("Saved today"). |
| `src/lib/queries/get-library-bookmarks.ts` (+ `.int.test.ts`) | Bookmarks del usuario de la sesión con el resumen de card (`POST_SUMMARY_SELECT` embebido vía `posts!inner`), alias `saved_at:created_at`, orden saved_at desc, **solo posts published** (`eq('post.status','published')`). Anónimo → `[]`. |
| `src/components/ui/library-tabs.tsx` (+ test) | Tabs presentacionales (patrón f6/f12/f13): "Saved stories" activo (Geist 14/600 + underline 2px accent) + "Reading history"/"Highlights" muted + rule `border-subtle`. Sin botones muertos. |
| `src/components/ui/library-hint.tsx` (+ test) | Icono lucide `bookmark` 14 `text-accent-primary` (aria-hidden) + "Tap the bookmark on any story to add it here." Geist 13 muted, padding-top 16. |
| `src/app/(main)/library/page.tsx` (+ test) | Server Component. Cinturón `getSessionProfile` → `redirect('/signin')` (el middleware f8 ya protege antes). Header izq (gap 12, padding [52,120,32,120]): "Your library" Playfair 44/700 + sub Inter 15 secondary. Tabs (padding [0,120]). Sección gap 24 padding [36,120,72,120]: count real Geist 13 muted + grid 3-col gap 40 de `PostCard` (bookmarked, meta `formatSavedLabel`) + `LibraryHint`. `generateMetadata` ("Your library — gusblog"). |
| `e2e/library.spec.ts` | Anónimo → /signin (ambos viewports). Flujo desktop: usuario e2e nuevo por run → /library vacía → bookmark desde `/post/el-rio-recuerda` → card + count "1 story saved…" + "Saved today" → quitar desde la card → estado vacío de nuevo (también tras reload). Re-ejecutable sin db:reset. |

## Archivos modificados

- `src/components/ui/post-card.tsx`: nueva prop opcional `meta?: string`
  que sustituye "Jun 4 · 6 min read" (extensión, no card duplicada; usos
  existentes intactos — la firma anterior sigue valiendo).
- `src/components/ui/post-card.test.tsx`: +1 test de la prop `meta`
  (y de que la meta de fecha NO aparece cuando hay override).
- `progress/current.md`: bitácora.

## Decisiones

1. **Estado vacío** (decisión del explore, el .pen no trae frame vacío):
   header + tabs + "No stories saved yet" (Geist 13 muted, en el lugar
   del count) + el `LibraryHint` como guía. Sin ilustraciones inventadas.
2. **Count real**: `N stories/story saved · about M minutes/minute of
   reading`, con M = suma de `readingTimeMinutes(post.content)` (util f6).
   Singular/plural en ambas mitades.
3. **Solo published**: el `!inner` + filtro en la query; verificado por
   int test con un draft propio bookmarkeado que NO aparece.
4. **Quitar bookmark saca la card**: sin código nuevo — `toggleBookmark`
   (f11) ya hace `revalidatePath('/', 'layout')` y el router refresca la
   página; verificado por E2E (card desaparece y el vacío persiste tras
   reload).
5. **BookmarkButton visible en las cards de /library**: el frame no pinta
   el icono en la fila Meta, pero es la extensión ya aprobada del PostCard
   (f11) y es lo que hace funcional el acceptance de quitar desde la
   biblioteca.
6. Las tabs inactivas son texto plano (sin interacción falsa), patrón de
   todos los tabs del repo.

## Verificación

- `./init.sh` → **verde** (69 test files / 355 unit tests; lint,
  typecheck, hex-check OK).
- `pnpm test:int` → **22 files / 92 tests verdes** (incluye los 4 nuevos
  de `get-library-bookmarks`).
- `pnpm e2e library.spec.ts` → 3 passed / 1 skipped (mobile del flujo,
  responsive llega en f21).
- `pnpm e2e` (suite completa) → **38 passed / 16 skipped**, cero
  regresiones.
- `pnpm test:int` **re-ejecutado tras los e2e, sin reset** → verde
  (los usuarios e2e desechables no contaminan).

## Fidelidad visual (vs `progress/design-refs/N5LvLh.jpeg`)

Captura real: `progress/design-refs/impl-f17-library.png` (usuario
desechable con 3 bookmarks, full-page 1440, contra el dev de :3000 —
**no** se tocó el servidor del usuario; Next 16 impide un segundo
`next dev` del mismo directorio en :3001, mismo patrón de reutilización
que usa Playwright).

- Estructura idéntica: Nav → header izq ("Your library" Playfair grande +
  sub secondary) → tabs con "Saved stories" subrayado accent → count
  muted → grid 3-col (cover radius-xl, pill, título Playfair, excerpt,
  avatar + autor · "Saved …") → hint con bookmark accent → footer.
- Tokens: surface-primary de fondo, accent en underline/icono/pill,
  muted en count/meta. Cero hex nuevos.
- Diferencias esperadas: textos/imágenes del seed; meta "Saved today"
  (los bookmarks de la captura son recientes); icono bookmark en la fila
  Meta de cada card (extensión f11, ver decisión 5).

Pendiente del reviewer: `./init.sh --full` + captura propia
(`review-f17-library.png`) + veredicto.
