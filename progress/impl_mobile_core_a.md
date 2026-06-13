# Implementación f21 — sub-tarea A (mobile_core: MobileNav + TabBar + Home + Article)

> Implementer A. Alcance: componentes MobileNav (PvN67) y TabBar (ggg9M),
> integración en el layout `(main)`, y adaptación <768px de Home (rqTYe) y
> Article (k2AKJQ). Auth, Write y el e2e mobile quedan para la sub-tarea B.
> Estrategia responsive: overrides `max-md:` sobre el desktop existente +
> `md:hidden` para el chrome mobile — cero cambios de clase en desktop
> (mínimo riesgo de regresión; Tailwind ordena las variantes después de las
> utilidades base, así que `max-md:` siempre gana dentro de su media query).

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/components/ui/wavy-rule.tsx` (+test) | Nav Wavy Rule gtefR extraída de TopNav, con prop `position: top\|bottom` (TabBar la usa arriba) |
| `src/components/ui/crayon-circle.tsx` (+test) | Crayon Circle dsK0V extraído de TopNav; escala al contenedor (logo 32/26, Write 46) |
| `src/components/ui/back-button.tsx` (+test) | Back de la M Article Bar: `router.back()` con flecha 22 |
| `src/components/layout/mobile-nav.tsx` (+test) | Mobile Nav PvN67: menú 22 + logo crayon 26 "gusblog" 19 centrado + search 20 + avatar 30 (UserMenu) / user-round → /signin; regla wavy inferior; `md:hidden` |
| `src/components/layout/tab-bar.tsx` (+test) | Tab Bar ggg9M: fija abajo, surface-card, regla wavy superior, house/search/Write (círculo crayon 46 + pluma + shadow-crayon)/bookmark/user-round; item activo por ruta accent-primary vs text-muted; `md:hidden` |

## Archivos modificados

- `src/app/(main)/layout.tsx` — TopNav y Footer en wrappers `max-md:hidden`;
  añade `<MobileNav user/>` y `<TabBar/>`; `max-md:pb-20` reserva la altura
  de la barra fija.
- `src/components/layout/top-nav.tsx` — consume WavyRule/CrayonCircle
  extraídos (sin cambio visual).
- `src/components/layout/user-menu.tsx` — prop `size` (36 desktop, 30 en
  MobileNav según PvN67).
- `src/app/(main)/(home)/page.tsx` — Hero 1 col (ilustraciones `max-md:hidden`,
  título 34/1.15, sub 14 a 300w, caption de writers solo desktop), Featured
  px-4, FeedTabs sin Audio en mobile (M Tabs solo trae Latest/Popular/Following),
  sección feed px-4/gap-6, Newsletter `max-md:hidden` (el frame rqTYe cierra
  la Home en el feed + TabBar).
- `src/components/ui/feed-grid.tsx` — `max-md:grid-cols-1 max-md:gap-y-8`.
- `src/components/ui/featured-story-card.tsx` — `max-md:flex-col`, imagen
  200h full-width, contenido px-5/py-6, título 26, CTA "Read the story" solo
  desktop (el frame mobile cierra la card en la meta).
- `src/components/ui/post-article.tsx` — M Article Bar `md:hidden` (BackButton
  + BookmarkButton real + share/ellipsis decorativos), título 30/1.18, byline
  apilado y centrado (avatar sobre nombre/fecha) sin fila de iconos en mobile
  (`max-md:hidden`; el bookmark vive en la barra), hero 220h con margen 16,
  body 16/1.7, tag row con wrap, bio card apilada/centrada.
- `src/app/(main)/post/[slug]/page.tsx` — More stories: px-4, header apilado,
  grid 1 columna en mobile.
- `e2e/topic.spec.ts` — el assert del CTA del featured (corría también en
  mobile-390) pasaba de `getByRole` (requiere visibilidad) a locator de DOM
  `a[href^="/post/"]` con el mismo `toHaveAttribute`: cobertura equivalente
  en ambos projects, porque el CTA ahora es solo-desktop por diseño.
- Tests actualizados: `layout.test.tsx` (queries scoped al nav Main + asserts
  del chrome dual), `post-article.test.tsx` (5 botones, 2 bookmarks, barra
  mobile, fila de iconos max-md:hidden, mock de useRouter), `featured-story-card.test.tsx`,
  `feed-grid.test.tsx`, `user-menu.test.tsx` (+1 test cada uno).

## Decisiones de diseño (registradas)

1. **Menú hamburguesa funcional**: el icono `menu` de PvN67 es estático en el
   mockup; abre un menú accesible con Stories/Topics/Authors/About (+ Sign in
   / Get started sin sesión). Mismo precedente que el UserMenu de la f8:
   "nada decorativo sin efecto" y paridad de navegación con el TopNav.
2. **MobileNav no se renderiza en `/post/*`**: el frame Mobile/Article no lo
   lleva; el artículo usa su M Article Bar (back + acciones).
3. **TabBar sin sesión**: /write, /library y /settings ya redirigen a /signin
   vía middleware (f8), así que la barra no necesita conocer la sesión.
   Mapeo: bookmark → /library, user-round → /settings.
4. **Clap en mobile**: la barra del frame solo trae bookmark/share/ellipsis y
   el byline mobile no tiene fila de iconos → el clap queda solo-desktop por
   ahora (engagement.spec ya se salta mobile; revisable en f22/B si se quiere).
5. **CTA del hero**: se mantienen "Start reading"/"Become a writer" (el
   mockup mobile dice "Write"; los textos pueden diferir, la composición no).
6. **Footer y Newsletter solo desktop**: los frames mobile terminan en el
   feed/TabBar; la navegación inferior la cubre la barra fija.
7. **Status Bar (9:41/wifi)**: no implementado (cromo iOS del mockup).

## Verificación

- `./init.sh` → **verde completo** (lint, typecheck, 101 files / 506 tests
  unitarios, cero hex fuera de globals.css).
- `pnpm exec playwright test` (suite completa, **ambos projects**):
  **46 passed, 20 skipped, 0 failed**. Los skipped son los `test.skip(isMobile)`
  preexistentes (auth/write/settings/etc., que cubre la sub-tarea B/f22).
  home/article/auth/engagement/topic re-verificados en ambos projects.
- Sin scroll horizontal a 390px en `/` ni en `/post/el-rio-recuerda`
  (assert programático con `scrollWidth > clientWidth` → false en ambas).

## Evidencia visual (en progress/design-refs/)

| Captura real | Referencia Pencil | Veredicto |
|---|---|---|
| `impl-f21a-home-390.png` (+`-vp`) | `rqTYe.jpeg` | Fiel: MobileNav (menú/logo/search+avatar), hero 1 col centrado (pill, 34px, sub, 2 botones), featured 1 col (imagen 200h, pills, título, excerpt, byline sin CTA), tabs, feed 1 col, Show more, TabBar fija |
| `impl-f21a-article-390.png` (+`-vp`) | `k2AKJQ.jpeg` | Fiel: M Article Bar (back + bookmark/share/ellipsis), pill centrado, título 30 centrado, byline apilado (avatar sobre nombre/fecha — corregido tras la 1.ª captura), hero 220h, body 16/1.7, tags, bio card apilada con Follow, More stories 1 col, TabBar |
| `impl-f21a-home-1440.png` | frame ogQAa (Home desktop) | Sin regresión: idéntico al cierre de la f20 (nav links, hero con ilustraciones, featured 2 col, feed 3 col, newsletter, footer) |
| `impl-f21a-article-1440.png` | frame b7LwnQ | Sin regresión |

Nota: el círculo oscuro "N" abajo-izquierda en las capturas 390 es el badge
de devtools de Next (solo `pnpm dev`), no parte de la UI.

## Estado

Sub-tarea A completa. Pendiente para B: 5 pantallas auth (ksJo2/K06an/I9mwE/
YPutl/B4FXp), Write (P9L6xs) y el spec e2e mobile home → artículo → signin
(+ quitar los `test.skip(isMobile)` que correspondan). La feature 21 queda
`in_progress`; el cierre lo decide el reviewer tras B.
