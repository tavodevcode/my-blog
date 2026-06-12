# Implementación — Feature 16: about_page

> Implementer, 2026-06-12. Fuente de verdad: `progress/explore_about_page.md`
> (estructura de m30S7a verificada por el leader vía pencil) +
> `progress/design-refs/m30S7a.jpeg`. Sin MCP pencil en esta sesión.

## Archivos

### Nuevos

- `src/app/(main)/about/page.tsx` — Server Component 100% estático fiel a
  m30S7a: hero (kicker ABOUT GUSBLOG, h1 Playfair 50/700 w720, intro Inter
  17 lh1.7 w580, About Plate 860×380), Values (3 cards), Numbers row, CTA.
  `generateMetadata` con título + intro. El Nav (About activo por pathname)
  y el Footer los pone el layout del grupo (main).
- `src/app/(main)/about/page.test.tsx` — 7 tests RTL: hero con copy exacto,
  plate decorativa (aria-hidden, rotación, crayon, ilustración correcta),
  3 value cards con títulos/descripciones exactos, value marks (crayon
  circle accent-secondary), numbers estáticos con tokens, CTAs con hrefs y
  variantes, metadata.
- `e2e/about.spec.ts` — navegación nav About → /about: h1 visible,
  About con `aria-current="page"` (squiggle), CTAs con sus hrefs.
  Mobile skip (la About responsive llega en la f22, frame E4IT27).

### Sin cambios necesarios

- `top-nav.test.tsx` ya cubre "About activo en /about" en su `it.each`
  (`['/about', 'About']`) — el acceptance del nav estaba testeado desde f3.

## Decisiones de diseño

- **Copy 100% estático del diseño**, incluidos los números de marketing
  (2,400 / 18k / 1) — precedente trust line f6, indicado en el explore.
  NO se sustituyen por datos reales.
- **Value Mark 44×44**: misma geometry del crayon circle (viewBox 32,
  patrón de `AuthMailMark`/`TopNav`), fill `accent-secondary`, stroke
  crayon 1.3 rendered → `strokeWidth 0.95` en unidades del viewBox
  (1.3 × 32/44). Iconos lucide 20: `heart-handshake`, `feather`, `bird`.
- **About Plate**: `rotate-[1.5deg]` (la rotación -1.5 del .pen equivale a
  CSS 1.5deg según el explore), `rounded-xl`, `border-[1.5px] border-crayon`,
  `shadow-crayon`, `aria-hidden` (decorativa, la intro ya describe el tono);
  `next/image` con `public/images/generated-1781142970070.png` (860×380).
- **Value cards**: `bg-surface-card` + grain multiply (patrón del Writers
  CTA de f15), `rounded-xl`, `shadow-featured`, `p-7`, `gap-3`, `flex-1`.
- **Paddings del frame**: hero [56,120,48,120], values [24,120,56,120],
  numbers [16,220,56,220] con `justify-between`, CTA [0,120,72,120].
- Botones del CTA con el `Button` compartido (`href`): primary 138×42 →
  `/write` (protegida: sin sesión redirige a /signin — honesto), secondary
  131×42 → `/`.
- Secciones con `aria-label` (`Our quiet terms`, `gusblog in numbers`,
  `Pull up a chair`) para regiones testeables, patrón de /authors.
- Cero hex fuera de globals.css; sin dependencias nuevas; sin Supabase
  (página estática, sin capa de datos).

## Verificación

### ./init.sh (rápido) — VERDE

```
[OK]    Cero literales hex fuera de globals.css
[OK]    pnpm lint limpio
[OK]    Typecheck limpio
[OK]    Tests unitarios verdes
 Test Files  65 passed (65)
      Tests  334 passed (334)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

### E2E — VERDE

- `pnpm exec playwright test e2e/about.spec.ts` → 1 passed, 1 skipped
  (mobile-390, f22).
- Suite completa `pnpm run -s e2e` → **35 passed, 15 skipped** (los skips
  son los mobile pendientes de f21/f22). Sin regresiones en e2e previos.

## Fidelidad visual (vs `progress/design-refs/m30S7a.jpeg`)

Captura propia a 1440 full-page (dev en PORT=3001, sin tocar el :3000 del
usuario): `progress/design-refs/impl-f16-about-1440.png`.

| Elemento | Diseño m30S7a | Implementación | Veredicto |
|---|---|---|---|
| Nav | About activo con squiggle | Igual (aria-current + squiggle) | ✓ |
| Hero | kicker + Playfair 50 + intro 3 líneas centrada | Igual, copy exacto | ✓ |
| About Plate | 860×380 rotada, stroke + sombra crayon, ilustración library | Igual (rotate 1.5deg, border-crayon 1.5, shadow-crayon) | ✓ |
| Values | 3 cards surface-card+grain, mark accent-secondary + icono, Playfair 21 | Igual, shadow-featured | ✓ |
| Numbers | 2,400 / 18k / 1 Playfair 44 accent-primary + labels Geist muted | Igual, estático | ✓ |
| CTA | Pull up a chair + Start writing (primary) + Read stories (secondary) | Igual, hrefs /write y / | ✓ |
| Footer | global | lo pone el layout (main) | ✓ |

Única diferencia: el diseño muestra el nav con sesión (Write + avatar) y la
captura es anónima (Sign in / Get started) — estado de sesión, no de la
página (mismo criterio que features previas).

## Pendiente para el reviewer

- `./init.sh --full` (int + build + e2e) y captura propia
  `review-f16-about.png` según el protocolo del explore.
- No marcado `done`: lo cierra el leader tras el veredicto.
