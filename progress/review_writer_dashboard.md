# Review — feature 18 `writer_dashboard`

**Veredicto:** APPROVED

> Reviewer, 2026-06-12. Worktree `suspicious-bhaskara-67f831`. Revisado contra
> `docs/architecture.md`, `docs/conventions.md`, `docs/verification.md`,
> `CHECKPOINTS.md`, el explore del leader y el acceptance del
> `feature_list.json` (id 18).

## Verificación ejecutable

| Check | Resultado |
|---|---|
| `./init.sh` | VERDE — lint, typecheck, hex-check, **76 files / 401 unit tests** |
| `./init.sh --full` | VERDE — supabase up, **int 25 files / 104 tests**, build OK, **e2e 42 passed / 18 skipped** (cero regresiones en auth/write/engagement/library…) |
| `pnpm test:int` re-ejecutado TRAS los e2e, sin reset | VERDE (25/104) — los usuarios e2e desechables no contaminan |

## Auditoría de seguridad (psql :54322 + probes live contra :3000)

1. **RPC `get_my_bookmark_counts`** (migración `20260612090000_writer_bookmark_counts.sql`):
   - `prosecdef=t`, `stable`, `search_path=''` fijado. Grants EXECUTE solo a
     `authenticated` (+ postgres/service_role); **anon: `permission denied`**
     verificado por psql con `set local role anon`.
   - Sin parámetros y filtra `p.author_id = auth.uid()`: imposible consultar
     counts de otro autor. Devuelve SOLO `(post_id, bookmark_count)` — jamás
     `user_id` de quién bookmarkeó.
   - Probada con claims simuladas: maya → 2 filas, Σ=11 (== ground truth
     superuser); juno → 0 filas (== ground truth). Sin agujero de RLS: las
     policies de `bookmarks` (`select_own`/`insert_own`/`delete_own`) y
     `posts` siguen intactas en `pg_policy`.
2. **`/write?draft=` solo drafts propios** (probes live con Playwright):
   - maya abre el draft de juno (`07f6af4c-…`) → **404**, sin rastro del
     contenido en el body.
   - uuid inexistente → **404**; id malformado (`no-es-uuid`) → **404**
     (la validación de `get-draft-for-edit.ts:14` evita el 22P02).
   - juno (dueño) → **200** con título precargado "Borrador: poemas del
     puerto". Int tests (`get-draft-for-edit.int.test.ts`, 4) cubren los
     mismos casos + published propio → null.
3. **`deleteDraftRow`** (`posts-core.ts`): doble cinturón verificado —
   filtro `eq('status','draft')` en código + `posts_delete_own` por RLS.
   Por psql, elias intentando `DELETE` del draft de juno → **0 filas** (y 0
   drafts ajenos visibles). Int tests (3): borra draft propio; JAMÁS
   published propio; JAMÁS draft ajeno. La action `deleteDraft` devuelve
   error honesto si 0 filas y `revalidatePath('/dashboard')` si borró.

## Stats reales (psql vs página renderizada, usuario seed junokade)

Ground truth psql: published **4**, drafts **1**, Σ claps recibidos **20**
(en **1** story), bookmarks recibidos **0**. Página renderizada (capturada
live): "Hello Juno — your words have **20 claps** and counting." / cards
**4** stories published + "1 draft in progress", **20** claps received +
"across 1 story", **0** bookmarks received **sin delta** (omisión honesta) /
tabs "Published (4)" y "Drafts (1)" / metas de fila "Published · May 18 · 0
claps · 0 bookmarks" … "Esquinas · Jan 19 · 20 claps" y draft "Draft ·
edited today · 61 words · ~1 min read" (61 == regexp de psql). **Cero
números inventados**: todas las cifras coinciden con la DB.

## Accesibilidad del menú ellipsis (verificado live)

`aria-haspopup='menu'`, `aria-expanded` false→true al abrir→false con
Escape; items `role=menuitem` (Edit draft / Delete draft); confirmación
`role=alertdialog` con descripción, error `role=alert`, **sin
window.confirm**; pointerdown fuera cierra; Cancel cierra el popover entero
(bug de toggle cazado y testeado). La isla client es solo el menú
(`story-row-menu.tsx`); fila, card y page siguen server.

## Arquitectura y convenciones

- Capas respetadas: queries en `lib/queries/` (patrón f5, tipadas, batch sin
  N+1 — 2 requests), action en `lib/actions/posts.ts` + núcleo
  `posts-core.ts` (patrón engagement-core f11), derivados puros en
  `lib/writer-stats.ts` / `lib/story-meta.ts`, componentes `ui/` puros
  (StatCard/StoryRow/DashboardTabs server, sin fetching), page que compone.
  Nadie importa `@supabase/supabase-js` directo.
- `database.types.ts` regenerado con la RPC tipada; typecheck estricto OK.
- Reutilización sin duplicar: `relativeDayLabel` extraído de saved-date
  (f17, outputs idénticos), `wordCount` de reading-time, `TagPill`
  extendido con tone `muted` (mismo patrón que `featured`), Button/crayon
  reutilizados.
- Tests colocados para TODO lo nuevo (stat-card 4, dashboard-tabs 4,
  story-row 3, story-row-menu 7, page 9, writer-stats 6, story-meta 4,
  saved-date/reading-time/tag-pill/write-editor extendidos) + 13 int tests.
- Higiene: solo pnpm (sin package-lock/yarn.lock), cero hex fuera de
  globals.css (init.sh), sin console.log ni TODOs (el grep solo encuentra
  la palabra española "TODOS"), `ejemplo-harness-subagentes-main/` intacto,
  sin archivos temporales en el repo.
- E2E `e2e/dashboard.spec.ts`: usuario nuevo por run, dashboard a cero
  honesto → crear draft → editar (mismo draft, count estable) → Cancel no
  borra → Delete confirmado borra y persiste tras reload + 404 de draft
  ajeno/inexistente. Re-ejecutable sin db:reset (verificado: int verdes
  tras e2e).

## Checkpoints

- C1: [x] (arnés completo, `./init.sh` exit 0)
- C2: [x] (solo f18 `in_progress`; current.md describe la sesión activa)
- C3: [x] (capas, cero hex, RLS en todas las tablas, sin supabase-js directo, lockfile único, referencia intacta)
- C4: [x] (tests colocados, lint/typecheck limpios, e2e + `./init.sh --full` verde, veredicto visual abajo, 401 unit tests verdes)
- C5: [x] (sin archivos sospechosos; la entrada de history.md y el `done` de f18 los cierra el leader tras este review, estado actual correcto)

## Fidelidad visual (frame Vspox @1440)

**APROBADA**

- Frame comparado: Writer Dashboard (`Vspox`, ref `progress/design-refs/Vspox.jpeg`) a 1440.
- Captura propia: `progress/design-refs/review-f18-dashboard.png` (full page,
  sesión junokade, contra el dev de :3000 del usuario en modo solo lectura —
  no se tocó el servidor) + viewport 1.5x para el detalle.
- Estructura idéntica: Nav → header space-between ("Your stories" Playfair
  44 + sub secondary | botón crayon "Write a new story") → 3 stat cards
  (surface-card + grano + shadow-featured, número Playfair + icono accent
  arriba-derecha, label caption, delta accent) → tabs con underline accent
  en el activo y Archived muted + rule → List Card con filas (título
  Playfair 19 + meta muted, pill derecha, ellipsis) y dividers inset.
- Tokens token a token correctos (accent-primary en iconos/underline/deltas,
  accent-secondary en pill Published, surface-secondary en pill Draft,
  muted en metas).
- Desviaciones: solo las ya aceptadas en el explore — números/labels reales
  del usuario en vez de los fake del frame (views/read-through/followers no
  existen), iconos feather/hand-heart/bookmark acordes a las métricas
  reales, tercera card sin delta (0 bookmarks: omisión honesta), Footer
  presente (decisión 8), menú real en el ellipsis (decisión 5). El badge
  circular abajo-izquierda es el overlay de Next dev, no parte de la app.
  **Ninguna desviación no documentada.**

## Cambios requeridos

Ninguno.

## Notas menores (no bloqueantes, para futuras features)

1. El e2e del "draft ajeno" cubre el uuid inexistente vía URL; el caso
   ajeno-real queda cubierto por el int test de `getDraftForEdit` y fue
   verificado live en este review (maya vs draft de juno → 404). Suficiente.
2. `progress/history.md` aún sin entrada de f18 y `feature_list.json` sigue
   `in_progress` — correcto a esta altura: los cierra el leader con este
   APPROVED en mano.
