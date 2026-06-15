# Review — feature 25 view_transitions_named

**Veredicto:** APPROVED

## Resumen
Capa de motion (shared elements de la View Transitions API) sobre el núcleo de
la f24. Solo añade `view-transition-name` (derivado de slug/username) en
portada/título de post, avatar de autor y crest/título de topic, más tokens y
animaciones de grupo en `globals.css`. No altera layout, color, tipografía ni
spacing de ningún componente. Cero dependencias nuevas.

## Checkpoints (acceptance feature 25)
- A1 — Portada/título/avatar morfean sin colisiones con varias cards en
  pantalla: [x]
- A2 — `prefers-reduced-motion: reduce` desactiva los shared elements: [x]
- A3 — Consulta al .pen vía MCP pencil registrada en el impl: [x] (con matiz, ver
  Fidelidad visual)
- A4 — Cero hex fuera de globals.css; E2E de navegación verde; `./init.sh`
  verde: [x]

## Unicidad de view-transition-name (foco crítico) — OK
Un nombre debe ser único en el documento en cada instante. Verificado:
- `viewTransitionName(group, id)` → `<grupo>-<id saneado>`; el id se sanea a
  `<custom-ident>` (`[A-Za-z0-9_-]`) y el prefijo garantiza inicio por letra
  (`src/lib/motion/view-transition-name.ts`). Nombres únicos por slug/username
  (PK lógica) → dos entidades distintas nunca colisionan.
- Avatar de autor: nombrado SOLO donde el autor es único por página — cards de
  directorio (`author-directory-card.tsx:50`), de búsqueda
  (`author-result-card.tsx:43`) y header de perfil
  (`author-profile-header.tsx:66,73`). En los bylines del feed (`post-card.tsx`,
  `featured-story-card.tsx`, `post-article.tsx`) el `Avatar` NO recibe
  `viewTransitionName` (prop opt-in en `avatar.tsx:27`) → un autor repetido en
  varias cards NO colisiona. Correcto.
- Home: `feedWithoutFeatured` filtra el slug del destacado de la grid
  (`src/app/(main)/(home)/page.tsx:196-198`) → el `post-cover-<slug>` del
  FeaturedStoryCard no se duplica con una PostCard del feed.
- Topic page: `splitTopicSpotlight` deja el featured fuera de `trending`
  (`src/lib/topic-insights.ts:62-71`, usado en `topic-content.tsx:29`) → sin
  solape de `post-cover/title-<slug>`. El FeaturedStoryCard es `max-md:hidden`
  (CSS, no desmontado) pero su slug nunca está en trending → sigue sin colisión.
- Article page: la hero usa `post-cover/title-<post.slug>`; las PostCards de
  "More stories" usan los mismos grupos por slug, pero `selectRelatedPosts`
  siembra `currentSlug` en `seen` (`src/lib/related-posts.ts:17`) → el post
  actual nunca reaparece en MoreStories. Sin colisión.

## Cero dependencias / cero hex
- `git diff HEAD -- package.json pnpm-lock.yaml` vacío → cero deps nuevas.
- `./init.sh` paso 5 verde + grep manual sobre `src/lib/motion`,
  `src/components/providers`, `transition-link.tsx`: cero hex fuera de
  globals.css. El diff de globals.css no introduce ningún hex nuevo (solo
  referencias a tokens y dos tokens de motion sin color).
- Sin `console.log`, sin `as any`, sin `eslint-disable` en los archivos nuevos.

## reduced-motion — OK
`globals.css:110-116`: `@media (prefers-reduced-motion: reduce)` aplica
`animation: none !important` sobre `::view-transition-group/old/new(*)`. El `(*)`
cubre TODOS los nombres dinámicos de shared element (no solo `root`), así que
los morfeos de la f25 quedan anulados igual que el crossfade de la f24. El
bloque `no-preference` (60-108) sube el timing shared a `(*)` y re-afirma el
crossfade de página en `(root)` por orden de fuente (misma especificidad). CSS
correcto.

## Arquitectura / neostandard / tests — OK
- La util de naming vive en `lib/motion/` (capa 3); los componentes `ui/` siguen
  puros (reciben slug/username por props, cero fetching). El nombre se pasa por
  `style` inline (no es color → no afecta el check de hex), mismo patrón que las
  CSS vars de `avatar.tsx`.
- 562 unit / 107 files verdes. Tests RTL nuevos comprueban que el
  `view-transition-name` se deriva del slug/username correcto en AMBOS extremos:
  post-card (cover+title), post-article (hero+title), featured (vía la util),
  author-directory/result (avatar), author-profile-header (avatar + placeholder),
  topic-header (crest+title), avatar (prop opt-in + combinado con sizeMobile),
  y la util en `view-transition-name.test.ts` (derivación, unicidad, saneo).
- `./init.sh` verde y `./init.sh --full` verde de punta a punta: lint,
  typecheck, integración, build de producción y E2E Playwright (spec
  `e2e/view-transitions.spec.ts`: Home→post→back y `reducedMotion: 'reduce'`) en
  desktop-1440 y mobile-390.

## Fidelidad visual (feature de UI/motion)
**APROBADA (con matiz de herramienta, no bloqueante)**
- Las MCP `pencil` NO estaban cargadas como tools en esta sesión (igual que para
  el implementer): no fue posible `get_screenshot` en vivo. Se usaron los frames
  cacheados en `progress/design-refs/` (W4saxa, b7LwnQ, n48PY, G1iXn), extraídos
  de Pencil en features previas.
- Justificación de que el cache basta AQUÍ: la f25 no cambia ni un pixel de
  layout/color/tipografía — solo añade un hook de motion y una animación de
  grupo. Los frames estáticos de esos componentes ya se verificaron contra
  Pencil en f6/f7/f12/f13/f21/f22, y un screenshot estático de Pencil no codifica
  la transición inter-ruta, así que no habría "frame de movimiento" que
  pixel-comparar aunque la tool estuviera disponible.
- Espíritu del movimiento (papel/crayon, suave): cumplido. Ease-out sin
  overshoot ni rebote (`--ease-shared: cubic-bezier(.22,.61,.36,1)`) y duración
  `320ms` un pelín mayor que el crossfade de página — asentamiento lento,
  coherente con la estética. Build + E2E confirman que el resultado renderiza y
  navega correctamente.
- Recomendación (no bloqueante): cuando las MCP pencil + Claude Preview estén
  disponibles, capturar para el registro la transición Home→post (cover/título
  morfeando) y card-autor→perfil (avatar morfeando) en Chromium 1440×900.

## Observaciones menores (no bloqueantes)
- `featured-story-card.test.tsx` no tiene un assert explícito del
  `view-transition-name` (sí lo tienen post-card y post-article, que cubren ambos
  extremos exactos de esa transición; la util está unit-testeada y el código es
  idéntico vía `sharedElementStyle('postCover'|'postTitle', post.slug)`). Mejora
  opcional a futuro, no afecta corrección.

## Comandos ejecutados
- `./init.sh` → [OK] Entorno listo · 562 passed (107 files) · cero hex · lint y
  typecheck limpios.
- `./init.sh --full` → [OK] Supabase arriba · integración verde · build de
  producción OK · E2E verdes (incluida view-transitions.spec.ts en desktop-1440
  y mobile-390).
- `git diff HEAD -- package.json pnpm-lock.yaml` → sin cambios (cero deps).

## Veredicto final
APPROVED. Procede marcar la feature 25 como `done`.
