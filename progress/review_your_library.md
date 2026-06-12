# Review — feature 17 `your_library` (/library)

**Veredicto:** APPROVED

> Reviewer, 2026-06-12. Review relanzado desde cero (el anterior quedó
> interrumpido sin archivo). Evidencia ejecutada en esta sesión, no heredada
> del informe del implementer.

## Alcance revisado

Archivos de la feature: `src/app/(main)/library/page.tsx` (+test),
`src/lib/queries/get-library-bookmarks.ts` (+int test),
`src/lib/saved-date.ts` (+test), `src/components/ui/library-tabs.tsx` (+test),
`src/components/ui/library-hint.tsx` (+test), `src/components/ui/post-card.tsx`
(+test, prop `meta`), `e2e/library.spec.ts`. No-feature:
`src/components/ui/write-editor.test.tsx` (endurecimiento anti-flakiness).

## 1. Arquitectura y convenciones — OK

- Capas respetadas: `library-tabs`/`library-hint`/`post-card` son `ui/` puros
  (props, cero fetching, cero Supabase, sin `"use client"` innecesario);
  `get-library-bookmarks` vive en `lib/queries` tipada con
  `TypedSupabaseClient`; la page solo compone (redirect cinturón + 2 queries
  + render). Ningún componente importa `@supabase/supabase-js`.
- Extensión de `PostCard` por prop `meta` (no card duplicada): usos
  existentes intactos, test de la prop y de que la meta de fecha NO aparece
  con override (`post-card.test.tsx:96-101`).
- Naming correcto (`kebab-case`, `getLibraryBookmarks`, `formatSavedLabel`,
  `UPPER_SNAKE` para constantes). Tests colocados al lado de cada archivo.
- Cero hex fuera de `globals.css` (grep manual + init.sh). Sin `console.log`,
  sin TODOs, sin npm/yarn (solo `pnpm-lock.yaml`), sin dependencias nuevas.
- Tabs presentacionales sin botones muertos (patrón f6/f12/f13), verificado
  por test (`queryByRole('button'|'link') → null`).

## 2. Verificación de datos (psql, puerto 54322) — OK

- Equivalente SQL de la query para el usuario seed `11111111-…`:
  devuelve `la-memoria-de-los-lugares` → `el-rio-recuerda` en orden
  `saved_at desc` exacto.
- Prueba del filtro `published`: inserté temporalmente un bookmark sobre el
  draft `borrador-poemas-del-puerto` para ese usuario → la query equivalente
  lo EXCLUYE (2 filas, solo published) mientras el count sin filtro da 3.
  Dato temporal borrado después (DB limpia).
- Anónimo → `[]` sin error (int test `get-library-bookmarks.int.test.ts:58`),
  y el int test cubre además el draft propio bookmarkeado que no aparece y
  el orden con dos posts del seed.

## 3. Casos borde — OK

- **Vacío:** "No stories saved yet" + hint, sin count ni cards — RTL
  (`page.test.tsx:140-149`) + E2E (usuario nuevo) + captura propia del
  estado vacío en browser real (header + tabs + texto muted + hint, fiel a
  la decisión del explore; el .pen no trae frame vacío).
- **Anónimo:** redirect a /signin — middleware (f8) + cinturón en la page
  (`page.tsx:37`, test con sentinel NEXT_REDIRECT) + E2E en ambos viewports.
- Bordes de la util: fecha futura → "Saved today"; cortes de tramo (1, 6,
  7, 13, 14 días) testeados con `now` inyectado (`saved-date.test.ts`).

## 4. Verificación ejecutable — TODO VERDE

- `./init.sh` → verde (69 test files / 355 unit; lint, typecheck, hex-check).
- `./init.sh --full` → **exit 0**: Supabase arriba, test:int verdes, build
  de producción OK, E2E verdes.
- Suite E2E completa re-ejecutada con conteos explícitos:
  **38 passed / 16 skipped / 0 failed** (10.8s). `library.spec.ts` corre en
  desktop-1440 (2/2) y mobile-390 (redirect anónimo passed; flujo skipped
  por diseño → responsive en f21). Cero regresiones en las suites previas
  (auth, article, engagement, write, home, topic, author, authors, search,
  about, reset-password).

## Fidelidad visual (vs `progress/design-refs/N5LvLh.jpeg`)

**APROBADA**

- Frame comparado: Your Library (`N5LvLh`) a 1440, full-page.
- Captura propia: `progress/design-refs/review-f17-library.png` (usuario
  desechable `e2e+review17-…` con 3 bookmarks, contra el dev de :3000 en
  modo solo lectura — el servidor del usuario NO se tocó; Next 16 impide un
  segundo `next dev` del mismo directorio). Crops a 100% de header/tabs y
  de cards revisados además de la vista completa.
- Coincide elemento a elemento: nav → "Your library" Playfair 44/700 +
  subtítulo secondary alineados a la izquierda → tabs con "Saved stories"
  semibold + underline accent y "Reading history"/"Highlights" muted + rule
  → count Geist 13 muted ("3 stories saved · about 3 minutes of reading",
  patrón exacto del frame) → grid 3-col gap 40 (cover radius-xl, pill,
  título Playfair 24, excerpt Inter, avatar 28 + autor · meta "Saved …")
  → hint con icono bookmark accent → footer.
- Desviaciones: ninguna de layout/color/tipografía. Diferencias aceptadas:
  textos/ilustraciones del seed (el damero de algunos covers viene baked en
  los assets generados, no es un bug de la card); meta "Saved today" por
  recencia de los bookmarks; icono bookmark visible en la fila Meta
  (extensión f11 ya aprobada, necesaria para el acceptance de quitar desde
  la biblioteca).
- Estado vacío también capturado y verificado en browser real.

## Checkpoints

- C1: [x] arnés completo, `.husky/pre-commit` ejecuta `./init.sh`, init exit 0.
- C2: [x] solo f17 `in_progress` (correcto: pendiente de cierre del leader);
  `progress/current.md` describe la sesión activa.
- C3: [x] capas OK, cero hex fuera de globals.css, sin supabase-js directo,
  RLS vigente (anónimo → [] verificado), sin console.log/TODOs, único
  lockfile pnpm, `ejemplo-harness-subagentes-main/` intacto.
- C4: [x] tests colocados, lint+typecheck limpios, E2E presente y
  `./init.sh --full` verde ejecutado por el reviewer, veredicto visual en
  este archivo, 355 unit tests verdes.
- C5: [x] sin archivos sospechosos (único untracked: la captura
  `review-f17-library.png`, parte del cierre); history al día hasta f16
  (la entrada de f17 corresponde al cierre del leader).

## Observaciones no bloqueantes

1. El endurecimiento de `write-editor.test.tsx` (paste + timeout 15000) es
   razonable y no debilita los asserts (los campos siguen pasando por
   onChange); verde 3/3 dentro de la suite.
2. Quedan posts `e2e-night-bus-bakery-*` de runs e2e en la DB local: patrón
   preexistente de write.spec (usuarios desechables), no introducido por
   esta feature; un `pnpm db:reset` los limpia cuando convenga.

## Cambios requeridos

Ninguno.
