# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** 40 — post_visibility_unlisted
- **Inicio:** 2026-06-16
- **Agente:** leader (coordina) → implementer

## Plan (40 post_visibility_unlisted) ← EN CURSO

Implementado por el implementer; informe en
`progress/impl_post_visibility_unlisted.md`. Pendiente de review.

- Migración aditiva `20260616120000_post_visibility.sql`: enum
  `post_visibility(public|unlisted)` + columna `visibility not null default
  'public'`. RLS de select INTACTA (un unlisted sigue legible por slug). Tipos
  regenerados y committeados.
- Filtro `visibility='public'` en TODAS las queries de listado (feed, featured,
  author-posts, topic-with-posts, search-posts) + conteos de directorios/stats
  (authors/topics directory, author-stats, search-authors, top-topics) +
  sitemap (vía get-sitemap-posts). NO filtra get-post-by-slug, writer-stories,
  library-bookmarks.
- Editor: radio Unlisted habilitado y controlado, posts.ts lee/valida/persiste
  visibility, get-draft-for-edit la precarga.
- Tests: int nuevo `post-visibility.int.test.ts` + e2e `post-visibility.spec.ts`
  + ajustes. `./init.sh` verde (703 unit), `--full`: build OK, 134 int verdes,
  e2e de la feature verde (2 fallos ajenos: a11y-seo:21 documentado y
  mobile-extended:76 flake de contención que pasa en aislamiento).

## Historial del lote (features 39–42)

Cuarto lote: editor de blog funcional (features 39–42), una a la vez,
`implementer` + `reviewer`.

- **39 editor_rich_text_markdown** ← DONE. Toolbar funcional (inserta markdown)
  + render markdown seguro en el artículo. Seed (texto plano) sigue bien.
  - **Dependencias nuevas (justificadas):** `react-markdown` (^10) + `remark-gfm`
    (^4). Razón: el cuerpo del post se guarda como markdown y hay que renderizarlo
    de forma SEGURA en /post/[slug]. react-markdown NO interpreta HTML crudo (sin
    `rehype-raw`): un `<script>` queda como texto, nunca como nodo ejecutable —
    evita XSS sin necesidad de un sanitizador aparte (DOMPurify). remark-gfm añade
    listas, tablas y autolinks de GitHub-flavored markdown. Alternativa descartada:
    `marked` + sanitizer manual (más superficie de error de seguridad y más código).
  - **Decisión Underline→Inline code:** markdown no tiene subrayado y sin rehype-raw
    un `<u>` quedaría como texto literal; el icono Underline decorativo del frame se
    sustituye por "Inline code" (1 icono de desviación, documentado en el informe).
  - **Excerpt:** `deriveExcerpt` ahora limpia la sintaxis markdown (encabezados,
    énfasis, citas, listas, links→texto, imágenes→alt, código inline) para que las
    cards y la `<meta description>` muestren texto plano. El seed (texto plano) pasa
    intacto.
- 40 post_visibility_unlisted ← EN CURSO (ver plan arriba).
- 41 scheduled_publish — control de fecha + published_at futura + policy RLS
  published_at<=now() + filtrado de listados.
- 42 cover_image_upload — Supabase Storage bucket + RLS + drag-and-drop real +
  next.config remotePatterns.
