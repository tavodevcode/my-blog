# Review — feature 28 a11y_and_seo

**Veredicto:** APPROVED

Gate de aprobación de la última feature del lote 24–28. Validados accesibilidad
(WCAG AA, cero serious/critical), performance/SEO (metadata/JSON-LD/sitemap/
robots/next-image) y verificación ejecutable (`./init.sh` y `--full`).

## Nota sobre el A11Y_REPORT.md (resuelto)
El `A11Y_REPORT.md` en raíz es el **re-audit del pase 2** y cierra con
`VERDICT: FAIL` por **una** única violación: AA-NEW-001 (ClapButton, estado
"clapped" comunicado solo por color a 2.20:1). El **pase 3** del implementer ya
la corrigió (ver `progress/impl_a11y_and_seo.md` líneas 317-343). Verificado en
código: `src/components/ui/clap-button.tsx:52` usa
`clapped ? 'text-accent-text' : 'text-text-secondary'` (antes accent-primary).
El reporte está STALE respecto al código actual; el estado real es **0
serious/critical** → equivalente a `VERDICT: PASS`. (Recomendación al leader:
regenerar `A11Y_REPORT.md` post-fix para dejar constancia del PASS; no bloquea
el cierre porque el código y los tests evidencian el fix.)

## Accesibilidad — verificado en código

### Cero serious/critical (12 originales + AA-NEW-001)
Las 12 violaciones (5 Level A + 7 Level AA) figuran RESUELTAS en el reporte y
confirmadas en código:
- A-001 avatares `alt={author.name}` (post-card, post-article ×2,
  featured-story-card, author-directory/result-card, author-profile-header);
  covers decorativos siguen `alt=''` (correcto).
- A-002 share/ellipsis → `<button disabled aria-label>`; icono interior
  aria-hidden.
- A-003 footer Help/Privacy/Terms/RSS → `<button disabled>` (sin `href='#'`).
- A-004/AA-005 focus trap propio + `aria-modal='true'` en CoverImagePicker y
  AvatarPicker.
- A-005 monograma `role='img'` + aria-label en el header sin foto.
- AA-001 anillo `:focus-visible` a `text-primary` + box-shadow (≥14:1).
- AA-002 readable text → `text-accent-text` (not-found, about, post link,
  signin "Forgot…", auth-back-link, stat-card delta).
- AA-003 TabBar activo `text-accent-text`.
- AA-004 `aria-required` + asterisco visible aria-hidden.
- AA-007 label dinámico Show/Hide password (auth + settings).
- AA-NEW-001 ClapButton clapped → `text-accent-text` (pase 3).

**Auditoría de `accent-primary` como TEXTO/ICONO legible o único diferenciador
de estado:** `grep` exhaustivo sobre `src/` (excluyendo tests). Todos los
`text-accent-primary`/`fill-accent-primary` restantes son legítimos:
- Decorativos `aria-hidden`: squiggle del nav (nav-link), Feather/Mail/Sparkles/
  CalendarDays/Bookmark, crayon-circle, auth-illustration/form sparkles.
- Superficies `bg-accent-primary` con label `text-inverse`/`text-on-light` que
  ya pasan AA (button primary, tag-pill featured, footer mark, story-row-menu,
  tabs underline).
- stat-card: `text-accent-primary` en el div wrapper, pero el número hijo
  override a `text-text-primary` y la delta usa `text-accent-text`.
- bookmark-button: `text-accent-primary` en estado saved PERO con
  `fill-current` (cambio de forma/relleno) como diferenciador no-cromático →
  no incumple 1.4.11 (a diferencia del clap, que sí dependía solo del color).
Ningún uso de accent-primary queda como texto legible ni como único affordance
de estado en light.

### Ratios recalculados a mano (fórmula WCAG relative luminance, script propio)
| Par | Recalculado | Reporte | Requisito | Resultado |
|-----|-------------|---------|-----------|-----------|
| accent-text `#955534` / surface-primary `#f3ebe2` (light) | **4.91:1** | 4.91 | ≥4.5 texto | PASS |
| accent-text `#955534` / surface-card `#fbf6ef` (light) | **5.38:1** | 5.38 | ≥4.5 texto | PASS |
| accent-text dark `#d4916e` / surface-primary `#1c1714` | **6.83:1** | 6.83 | ≥4.5 | PASS |
| accent-text dark `#d4916e` / surface-card `#25201b` | **6.21:1** | 6.21 | ≥4.5 | PASS |
| accent-primary `#d4916e` / surface-primary (control negativo) | **2.20:1** | 2.20 | <3 | confirma por qué NO se usa como texto |
Mis cálculos coinciden al céntimo con el reporte. accent-text light pasa
AA-texto-normal en ambas superficies.

### Tokens
- Los 16 tokens originales del `.pen` intactos en `@theme`
  (globals.css:10-24): 9 colores + 4 radios + (los 3 auxiliares pre-existentes
  crayon/crayon-shadow/text-inverse + text-on-light de f27 ya estaban). El nuevo
  `--color-accent-text` vive en globals.css:57 (light) y :134 (redefine dark).
- `./init.sh` paso 5: **cero literales hex fuera de globals.css**.

### Skip-link / main / focus-visible / gestión de foco
- `layout.tsx:41`: `<a href='#main' class='skip-link'>` PRIMER hijo del `<body>`
  → primer focusable. `.skip-link` oculto (top:-64px) → `:focus` top:8px visible,
  tokens, sin hex.
- `<main id='main' tabIndex={-1}>` por ruta (cada page renderiza su `<main>`;
  no coexisten dos `#main`).
- `:focus-visible` (globals.css:377) outline text-primary + box-shadow
  surface-primary, ≥14:1 en ambos temas; `main:focus` resetea outline (destino
  de foco programático, no control).
- `transition-router-provider.tsx`: `didMountRef` evita robar foco en carga
  inicial; en navegación cliente `requestAnimationFrame(focusNewPageHeading)`
  enfoca `#main h1` (inyecta tabindex=-1 si falta) o `#main`, con
  `preventScroll`. Corre también con reduced-motion. Cleanup con
  cancelAnimationFrame.

### Focus trap / aria-required / label password
- `use-dialog-focus-trap.ts`: foco inicial al primer focusable, trap
  Tab/Shift+Tab, Escape→onClose, retorno de foco al disparador en cleanup; cero
  deps. Cableado en ambos pickers con `aria-modal='true'`.
- `auth-text-field.tsx:53-64`: `aria-required` + `required` nativo + asterisco
  `aria-hidden` posicionado **absoluto** (right-11 si hay trailing, si no
  right-[18px]) para no restar ancho al input fluido 390px.
- `auth-password-field.tsx:46` y `settings-password-field.tsx:41`: aria-label
  dinámico `visible ? 'Hide password' : 'Show password'` + aria-pressed.

## Performance / SEO — verificado en código
- `generateMetadata` en post/[slug] (title absolute, description=excerpt,
  canonical, OG type=article + publishedTime/authors/images, Twitter
  summary_large_image; notFound → `{title:{absolute:SITE_NAME}}`),
  author/[username] (OG type=profile, notFound()), topic/[slug] (OG
  type=website, notFound()).
- JSON-LD Article: `buildArticleJsonLd` (util pura tipada) + `<JsonLd>` que
  serializa con `JSON.stringify` y escapa `<`→`<` (inyección imposible).
  Montado en la page del post.
- `sitemap.ts`: home (priority 1) + /about + /authors + posts published
  (lastModified) + autores + topics; rutas privadas EXCLUIDAS. `robots.ts`:
  allow '/', disallow /write,/library,/dashboard,/settings, sitemap absoluto.
- next/image: `FeaturedStoryCard` gana `priority` (hero LCP en Home),
  portadas/hero con sizes/priority correctos. Prefetch intacto vía
  TransitionLink.

## Checkpoints
- C1: [x] Arnés completo; `./init.sh` exit 0.
- C2: [x] Una sola feature in_progress (→ done aquí); `progress/current.md` de
  la sesión activa.
- C3: [x] Capas respetadas; cero hex fuera de globals.css; sin supabase-js en
  componentes; un único lockfile pnpm; referencia intacta.
- C4: [x] Tests al lado (597 unit/111 files, +26 vs lote previo); lint+typecheck
  limpios; E2E nuevos en `e2e/a11y-seo.spec.ts`; `./init.sh --full` ejecutado
  por el reviewer.
- C5: [x] Sin artefactos sospechosos trackeados; estado de la feature reflejado.

## Fidelidad visual (features de UI)
**APROBADA** — sin frame Pencil propio. La f28 es a11y/SEO: NO introduce
pantallas ni cambia composición. Los cambios visuales son (a) color de textos/
iconos que pasan de accent-primary a accent-text (misma familia terracota,
oscurecida; preserva identidad cálida del diseño) y (b) el asterisco de required
posicionado **absoluto** para no romper el layout 390px de los frames Mobile/
auth — verificado por el E2E de layout y por inspección de
`auth-text-field.tsx`. Decoración (sparkles, squiggle, crayon, pills, botones
primary) permanece en accent-primary del `.pen`. Sin desviaciones de layout/
tipografía/radius. Anillo de foco y tokens nuevos no regresan dark (dark-mode
E2E 6/6 según impl, focus reset verificado).

## Verificación (reproducida por el reviewer)
Comandos:
- `./init.sh` → **VERDE**: cero hex, lint neostandard, typecheck estricto,
  **597 unit / 111 files**.
- `./init.sh --full` (PLAYWRIGHT_WORKERS=2) → entorno OK, supabase up,
  integración verde, **build de producción OK**, E2E **83 passed / 21 skipped /
  2 failed**.
  - Fallos: `e2e/settings.spec.ts:26` (editar nombre/avatar) y
    `e2e/engagement.spec.ts:25` (clap+bookmark) — la flakiness de auth/
    navegación bajo paralelismo documentada en `impl_a11y_and_seo.md`.
  - **Reproducido aislado** `pnpm exec playwright test e2e/settings.spec.ts
    e2e/engagement.spec.ts --project=desktop-1440 --workers=1` → **4/4 PASS**.
    Confirmado: NO son regresiones, es contención de workers.
- E2E nuevos `e2e/a11y-seo.spec.ts` (`--workers=2`) → **10 passed / 2 skipped
  / 0 failed**: skip-link→#main, foco al h1 tras navegar, /sitemap.xml 200 con
  posts, /robots.txt 200 (sitemap + disallow privadas), HTML SSR del post con
  OG type=article + JSON-LD `@type:Article`, focus trap del CoverImagePicker
  (12 Tabs no escapan, Escape devuelve foco). Los 2 skips son por diseño
  (mobile salta h1-focus y dialog del editor solo-desktop).

## Cambios requeridos
Ninguno. Aprobado.
