# Exploración — Feature 18 `writer_dashboard` (/dashboard, frame `Vspox`)

> Leader, 2026-06-12. Fuente: MCP pencil (`get_screenshot` + `batch_get` de
> `Vspox` y sus hijos). Ref visual exportada:
> `progress/design-refs/Vspox.jpeg` (full frame 1440, JPEG 2x).
> El implementer NO tiene MCP pencil: este doc + el JPEG son su fuente de
> verdad de diseño.

## Estructura del frame `Vspox` (1440, surface-primary, layout vertical)

1. **Nav** — ref `wcsxw`, el TopNav estándar (f3). Sin cambios.
2. **Dash Header** (`YyR5g`, padding [52,120,32,120], space-between, center):
   - Izq (`lMSSG`, vertical gap 8): "Your stories" Playfair (`$font-heading`)
     44/700 `$text-primary` + sub Inter (`$font-body`) 15 `$text-secondary`.
     Copy del frame: "Hello June — your readers spent 96 hours with your
     words this month." → **96 hours es métrica inventada, ver desviaciones**.
   - Der: botón primary ref `EyXGJ` (mismo del nav) 186×42,
     label "Write a new story" → `/write`.
3. **Stat Cards** (`hD88u`, padding [8,120,32,120], gap 32, 3 cards
   `fill_container`): cada card = `$surface-card` + paper-grain multiply,
   `$radius-xl`, sombra doble (0/2/4 #00000008 + 0/12/32 #0000000f — es el
   shadow-featured del repo), padding [24,28], vertical gap 6:
   - Stat Top (space-between, center): número Playfair 36/700
     `$text-primary` + icono lucide 20 `$accent-primary`.
   - Stat Label: Geist (`$font-caption`) 13 `$text-secondary`.
   - Stat Delta: Geist 12 `$accent-primary`.
   - Frame: "12,418 / trending-up / views this month / +18% from May",
     "4,206 / book-open-check / full reads / 34% read-through",
     "2,431 / users-round / followers / +212 this month" → **TODO fake,
     ver desviaciones** (el acceptance manda stats reales).
4. **Dash Tabs** (`r4I82`, padding [0,120], patrón de tabs del repo):
   "Published (5)" activo (Geist 14/600 `$text-primary` + underline 2px
   `$accent-primary`), "Drafts (2)" y "Archived" muted (Geist 14
   `$text-muted`, underline transparente), + rule `$border-subtle` 1px
   fill. Cada tab padding-right 28, gap 10 label↔underline.
5. **Story List** (`IS3zt`, padding [32,120,72,120]): **List Card**
   (`xSSJU`, surface-card + grain, radius-xl, misma sombra, padding [8,0],
   vertical) con 5 filas alternadas con dividers:
   - **Fila** (padding [18,28], horizontal, center, gap 16):
     - Row Text (vertical gap 4, fill): título Playfair 19/700
       `$text-primary` + meta Geist 12 `$text-muted`.
     - Row Status: pill ref `n2Hj0` — "Published" w80 fill
       `$accent-secondary`; "Draft" w57 fill `$surface-secondary`.
     - Row More: icono lucide `ellipsis` 18 `$text-muted`.
   - **Divider**: wrap padding [0,28] con rectángulo 1px `$border-subtle`.
   - Metas del frame: published = "Published · Jun 6  ·  3,204 views · 41%
     read-through" (views/read-through fake); draft = "Draft · edited
     yesterday  ·  1,108 words · ~6 min read" (words/min read computables).
6. **Sin Footer en el frame** (acaba tras la lista con padding-bottom 72).

## Realidad del esquema (verificada en migración)

- `post_status` enum = `draft | published`. **No existe `archived`.**
- `posts.updated_at` real con trigger (`posts_set_updated_at`) → sirve para
  "edited …" de drafts. `published_at` para published. `content` → words y
  `readingTimeMinutes` (util f6).
- Claps recibidos = Σ `claps.count` sobre posts del autor; bookmarks
  recibidos = count de `bookmarks` sobre posts del autor.
- `saveDraft`/`publishPost` (f10) **ya soportan `draftId`** (update path +
  RLS), pero `/write` NO carga un draft existente: el editor arranca vacío
  y solo conoce `draftId` tras el primer save de la sesión. **Editar un
  draft requiere extender `/write`** (ver decisiones).

## Decisiones del leader (desviaciones aceptadas y mandatos)

1. **Stats reales, cero números inventados** (acceptance + patrón honesto
   del repo; los 2,400/18k/1 estáticos de /about son marketing, esto son
   datos del usuario): las 3 cards pasan a
   - "stories published" (icono `feather` o `book-open-check`) = count
     published del usuario.
   - "claps received" (icono `hand-heart`, consistente con f11) = Σ claps.
   - "bookmarks received" (icono `bookmark`) = count bookmarks.
   La línea Delta solo si se deriva de datos reales (p. ej. "N drafts in
   progress" en la card de stories, "across N stories" en claps/bookmarks);
   si no aporta, se omite — NUNCA porcentajes/♯ inventados.
2. **Sub del header sin métricas fake**: "Hello {nombre de pila} — " +
   copy derivado de datos reales (p. ej. "your words have N claps and
   counting." con el Σ real) o copy estático sin números. Decide el
   implementer, sin inventar cifras.
3. **Tabs Published (N) / Drafts (N) con counts reales y FUNCIONALES**
   (el acceptance exige listar y operar drafts): navegación por
   searchParam (`/dashboard?tab=drafts`, server-rendered, tab activo según
   param; default published) — links reales, no botones muertos.
   **Archived se queda presentacional muted** (no hay estado en la DB;
   patrón tabs decorativos f6/f12/f13/f17) — sin tab fantasma interactiva.
4. **Metas de fila reales**: published → "Published · {Mmm D} · N claps ·
   N bookmarks" (datos reales por post); draft → "Draft · edited {relativo
   de updated_at} · N words · ~M min read" (relativo reutilizando/extendiendo
   `saved-date.ts` de la f17 o util propia con test; words/min desde
   content con `readingTimeMinutes`).
5. **Row More (ellipsis) = menú real, no icono muerto**: en filas draft →
   "Edit draft" (→ `/write?draft={id}`) y "Delete draft" (con
   confirmación accesible inline o popover propio — **PROHIBIDO
   window.confirm**, conventions); en filas published → "View story"
   (→ `/post/{slug}`). Client island mínima; cards/filas siguen server
   donde se pueda.
6. **Editar draft = extender `/write`**: la page de `(editor)/write` lee
   `searchParams.draft`, carga el draft PROPIO (query con sesión; si no es
   suyo o no existe o no es draft → redirect/notFound honesto) y pasa
   initial values a `WriteEditor` (props opcionales initialTitle/Body/
   Cover/Topics/DraftId; el hidden draftId arranca con el id). RLS ya
   protege el update. Tests RTL del editor con initial values.
7. **Borrar draft**: Server Action nueva `deletePost`/`deleteDraft` en
   `src/lib/actions/posts.ts` (solo drafts propios — guard de status +
   RLS; `revalidatePath`), con confirmación en UI. E2E del acceptance:
   crear draft (flujo write) → aparece en Drafts → borrar con confirmación
   → desaparece.
8. **Ruta protegida**: `(main)/dashboard/page.tsx` con cinturón
   `getSessionProfile` → `redirect('/signin')` (patrón f17) + middleware.
   **Footer presente** aunque el frame no lo pinte (el frame corta tras la
   lista; /dashboard vive en `(main)` y hereda Nav+Footer — desviación
   aceptada, igual criterio que estados de sesión en f16).
9. **Estados vacíos honestos**: sin published → mensaje muted en la List
   Card (p. ej. "No published stories yet." + CTA write ya presente en el
   header); sin drafts → "No drafts yet.". Sin ilustraciones inventadas.
10. **Queries patrón f5** en `src/lib/queries/` con int tests: stats del
    autor (published count, drafts count, Σ claps, count bookmarks — en
    pocas queries batch, sin N+1) y lista de stories del autor por status
    (título, slug, status, published_at, updated_at, content para
    words/min, claps/bookmarks por post para la meta). Reutiliza
    `getAuthorStats` (f12) si encaja sin N+1.

## Riesgos / focos del review

- Carga de draft ajeno por URL (`/write?draft=<id ajeno>`) debe fallar
  honesto (redirect o notFound) — probar con psql/e2e.
- `deleteDraft` jamás debe poder borrar un post published ni ajeno
  (guard + RLS; int test).
- El menú ellipsis no debe robar el layout de la fila (gap 16, center) ni
  romper accesibilidad (aria-expanded, focus, Escape).
- Counts de tabs y stats consistentes entre sí y con psql.
- E2E re-ejecutable sin db:reset (usuario e2e desechable por run, patrón
  f11/f17).
