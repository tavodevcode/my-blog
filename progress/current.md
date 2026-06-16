# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** 41 — scheduled_publish
- **Inicio:** 2026-06-16
- **Agente:** leader (coordina) → implementer

## Plan (41 scheduled_publish) ← IMPLEMENTADO, pendiente de review

Programar la fecha de publicación (`published_at` futura = post programado: no
visible para anon hasta su fecha; el dueño sí lo ve). Informe completo en
`progress/impl_scheduled_publish.md`.

**Resultado:** `./init.sh` verde (713 unit), `pnpm test:int` verde (145 int),
`pnpm build` OK, e2e de la feature verde (2 desktop). `./init.sh --full`:
108 e2e passed + 1 fallo AJENO y DETERMINISTA (`a11y-seo.spec.ts:21`, deuda
preexistente f28, documentada y fuera de scope). Sin fallos nuevos.
Decisión fecha pasada → publica ya; no parseable → error claro. Migración RLS
aditiva `20260616130000_scheduled_publish.sql`. `database.types.ts` coherente
(la policy no cambia tipos). NO marcada `done`: espera veredicto del reviewer.

- **Editor (`write-editor.tsx`):** sustituir el bloque estático "Publish now"
  por un control real `<input type='datetime-local' name='publishAt'>`
  estilizado con tokens (mismo contenedor border-subtle + Calendar icon del
  frame). Controlado (sobrevive a las form actions). Vacío = "Publish now".
  Precarga opcional al editar draft (los drafts no tienen fecha → no precarga;
  documentado).
- **Server Action (`posts.ts` publishPost):** leer `publishAt`. Vacío/ausente
  → `published_at = now()`. Con valor → parsear; inválida (no parseable) →
  error claro; **pasada → publica ya (now())**, **futura → programado**
  (decisión documentada). `status='published'` siempre; mantiene el constraint
  `published_requires_date`. saveDraft NO cambia.
- **Migración RLS aditiva** (timestamp posterior a la f40): drop+create de
  `posts_select_published_or_own` →
  `using ((select auth.uid()) = author_id OR (status='published' AND
  published_at <= now()))`. El dueño ve sus programados; anon/otros no, ni por
  slug. Regenerar `database.types.ts` (la policy no cambia tipos, pero se
  versiona).
- **Listados:** añadir `.lte('published_at', now ISO)` a TODAS las queries de
  listado de posts publicados (feed/featured/author/topic/search/sitemap +
  conteos de directorios/stats), defensa en profundidad. `get-post-by-slug`
  NO añade filtro de fecha (RLS decide: anon→404, dueño→ve).
  `get-writer-stories` NO se filtra por fecha (el dueño ve sus programados).
- **Tests:** int nuevo `scheduled-publish.int.test.ts` (RLS + listados con
  fecha futura) + e2e `scheduled-publish.spec.ts`. `./init.sh` + `--full`.

## Plan (40 post_visibility_unlisted) ← DONE (lote anterior)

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
