# Explore — About Page (feature 16: about_page)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7) contra `my-blog.ui.lib.pen`. Subagentes sin MCP pencil:
> este archivo + `progress/design-refs/m30S7a.jpeg` son la fuente de
> verdad. Página 100% ESTÁTICA (todo el copy sale del diseño, tal cual).

## Frame About Page — `m30S7a` (1440, vertical, surface-primary)

Nav (About activo — gratis por ruta `/about`) → Hero → Values → Numbers →
CTA → Footer global.

### About Hero — vertical, gap 18, centrado, padding [56,120,48,120]

- Kicker "ABOUT GUSBLOG" Geist 12/500 letterSpacing 1.5 muted.
- Título "A quiet corner of the internet" Playfair 50/700 lh 1.15
  centrado w720.
- Intro: "gusblog is a small publishing house disguised as a website. No
  feeds that never end, no metrics that shout. Just writers who take
  their time, and readers who appreciate that." Inter 17 lh 1.7 centrado
  w580 `$text-secondary`.
- **About Plate**: 860×380, radius-xl, rotación -1.5° (= CSS
  `rotate(1.5deg)`), imagen `public/images/generated-1781142970070.png`
  (verificada), stroke crayon 1.5 + sombra crayon, aria-hidden.

### Values Section — vertical, gap 32, centrado, padding [24,120,56,120]

- "Our quiet terms" Playfair 30/700.
- Fila de 3 Value Cards (gap 40, fill): cada una surface-card+grain,
  radius-xl, `--shadow-featured`, padding 28, gap 12, centrada:
  - **Value Mark 44×44**: la MISMA geometry del crayon circle (viewBox
    `0 0 32 32`) escalada a 44, fill `$accent-secondary`, stroke crayon
    1.3, con icono lucide 20 `$text-primary` centrado.
  - Título Playfair 21/700 + desc Inter 14 lh 1.6 centrada.
  - Cards: "Be kind" (icono `heart-handshake`) "Comments are letters,
    not megaphones. We edit for warmth and read twice before replying." /
    "Write honestly" (`feather`) "No growth hacks, no content strategies.
    Write the thing you would want to find." / "No noise" (`bird`) "One
    newsletter a week. No pop-ups, no autoplay, nothing that blinks at
    you."

### Numbers Row — space_between, padding [16,220,56,220]

3 columnas (gap 4, centradas): valor Playfair 44/700 `$accent-primary` +
label Geist 13 muted: "2,400 / writers", "18k / weekly readers", "1 /
good story every Sunday". Copy de marketing ESTÁTICO del diseño
(precedente trust line f6 — NO sustituir por datos reales).

### About CTA — vertical, gap 16, centrado, padding [0,120,72,120]

- "Pull up a chair" Playfair 30/700.
- Fila gap 14: "Start writing" primary 138×42 → `/write` (protegida: sin
  sesión redirige a /signin — correcto y honesto) + "Read stories"
  secondary 131×42 → `/`.

## Acceptance

- Página estática fiel al frame; About ACTIVO en el nav con squiggle (ya
  sale por pathname /about — verificar en test).
- Verificación visual contra m30S7a; ./init.sh verde.

## Tests

- RTL: página (headings, 3 value cards, numbers, CTAs con hrefs, copy
  exacto del diseño); el nav marca About activo en /about (test existente
  del TopNav ya cubre pathname — añade el caso si falta).
- E2E mínimo barato: nav About → /about con h1 (opcional pero
  recomendado, en e2e existente de navegación o spec nuevo pequeño).

## Protocolo de fidelidad visual

1. Implementer: compara contra `m30S7a.jpeg` → `progress/impl_about_page.md`.
2. Reviewer: captura `/about` full-page 1440 (`review-f16-about.png`) y
   compara. `./init.sh` y `--full` verdes.
3. Leader: comparación final vía pencil contra m30S7a.
