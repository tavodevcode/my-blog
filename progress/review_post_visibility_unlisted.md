# Review — feature 40 post_visibility_unlisted

**Veredicto:** APPROVED

## Resumen
Visibilidad Unlisted: migración aditiva + columna `visibility` (enum public|unlisted,
default public, not null), tipos regenerados, filtrado de TODOS los listados de posts
publicados, `get-post-by-slug` intacto (link directo funciona), editor con radio Unlisted
habilitado/controlado/persistido y precargado al editar draft. Verificado contra el stack
local real.

## Checkpoints
- C1 (arnés): [x] `./init.sh` exit 0; archivos base y docs presentes.
- C2 (estado coherente): [x] solo 1 feature in_progress (la 40); pasa a done con tests verdes.
- C3 (arquitectura): [x] cambios en `lib/queries`, `lib/actions`, `components/ui`, `app`;
  cero hex fuera de globals.css (verificado por grep y por `./init.sh`); cero imports de
  `@supabase/supabase-js` en componentes; la migración no añade tabla nueva (no requiere RLS
  nueva) y NO altera la policy de select existente.
- C4 (verificación real): [x] tests unitarios nuevos colocados (write-editor.test.tsx,
  write/page.test.tsx); int test nuevo (post-visibility.int.test.ts); e2e nuevo
  (post-visibility.spec.ts); lint+typecheck limpios.
- C5 (cierre): [x] sin archivos basura; feature reflejada en su estado correcto.

## Validación punto por punto (foco del encargo)
1. **Migración aditiva**: [x] `supabase/migrations/20260616120000_post_visibility.sql` es archivo
   NUEVO (no se editó ninguna migración existente — confirmado por `git diff` sobre migrations/).
   Crea enum `post_visibility('public','unlisted')` + columna `visibility not null default 'public'`.
   Policy RLS `posts_select_published_or_own` (status='published' or own) SIN cambios: un unlisted
   sigue published → legible por slug. `database.types.ts` regenerado y coherente con una
   regeneración fresca contra la DB local (diff neto: columna en Row/Insert/Update + enum + tupla).
   `pnpm db:reset` aplica las 3 migraciones limpias.
2. **Listados filtran visibility='public'**: [x] feed, featured, author-posts, topic-with-posts,
   search-posts, get-authors-directory (count embebido + claps con `post.visibility`),
   get-topics-directory (count embebido), get-sitemap-posts (→ src/app/sitemap.ts). Consistencia:
   get-author-stats, search-authors, get-top-topics también filtran. Auditoría de TODAS las queries
   de posts: ninguna de listado quedó sin filtrar.
3. **get-post-by-slug NO filtra**: [x] (link directo a unlisted = 200). get-writer-stories y
   get-library-bookmarks NO filtran — decisión correcta y deliberada: el dueño ve sus propios
   unlisted y los bookmarks de un unlisted siguen accesibles para quien tenía el link.
4. **Editor**: [x] radio Unlisted sin `disabled` ni title "not supported yet"; ambos radios
   controlados por estado `visibility`; persiste en saveDraft y publishPost (`readVisibility`
   valida public|unlisted con default seguro 'public'); precarga desde `initialDraft.visibility`
   (get-draft-for-edit incluye `visibility` en el SELECT; write/page.tsx lo pasa). Estilo con token
   `accent-accent-primary`, cero hex.
5. **Tests**: [x] post-visibility.int.test.ts cubre exclusión en feed/featured/author/topic/search/
   sitemap/conteos, inclusión en getPostBySlug y RLS anon por slug. e2e cubre flujo Unlisted (200 +
   no en feed/search) y control Public (sí aparece). Ejecutados (ver comandos).
6. **Estilo**: [x] neostandard/TS estricto limpios; cero hex; cero imports directos de supabase-js
   en componentes.

## Comandos ejecutados (evidencia)
- `./init.sh` → **VERDE**: lint + typecheck + cero hex + **703 unit (125 files)**.
- `pnpm db:reset` → 3 migraciones aplicadas limpias (incl. 20260616120000_post_visibility.sql).
- `pnpm test:int` → **134 int verdes (31 files)**, incluye post-visibility.int.test.ts.
- `pnpm build` → **OK** (sitemap.xml entre las rutas).
- `pnpm exec playwright test post-visibility.spec.ts --workers=2` → **2/2 verde** (mobile skip por
  sidebar solo-desktop, igual que write.spec).
- `pnpm exec playwright test --workers=2` (suite completa) → **105 passed, 25 skipped, 2 failed**.

## Fidelidad visual
**N/A** — la feature no introduce frame de Pencil nuevo. Los radios de Visibility ya existían en la
sidebar Story settings; f40 solo habilita el radio Unlisted con el MISMO token de estilo del Public
(`accent-accent-primary`, label semibold), cambio simétrico cubierto por unit tests. Verificado cero
hex; sin desviaciones de token.

## Nota sobre los 2 fallos e2e (AJENOS a la f40)
- `mobile-extended.spec.ts:76` (scroll horizontal /dashboard a 390px): **flake de contención** —
  PASA en aislamiento (`--workers=1`). No es regresión; f40 no toca el layout mobile del dashboard.
- `a11y-seo.spec.ts:21` (foco en h1 tras navegar a /authors): **fallo DETERMINISTA, no flake** —
  falla también en aislamiento y con retries. **CORRECCIÓN al informe del implementer**, que lo
  etiquetó como "flake": NO es intermitente. AHORA bien: verifiqué que es **PRE-EXISTENTE y ajeno a
  la f40** — con los cambios de f40 stashed (base limpia pre-f40) el test falla idéntico. Es deuda
  de foco/View-Transition de la f28, no introducida por esta feature. Se aprueba porque no es
  regresión de la f40, pero conviene abrir una incidencia aparte para arreglar ese test de a11y.

## Cambios requeridos
Ninguno.
