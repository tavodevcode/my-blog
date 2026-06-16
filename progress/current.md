# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** 39 — editor_rich_text_markdown
- **Inicio:** 2026-06-15
- **Agente:** leader (coordina) → implementer

## Plan

Cuarto lote: editor de blog funcional (features 39–42), una a la vez,
`implementer` + `reviewer`.

- **39 editor_rich_text_markdown** ← EN CURSO. Toolbar funcional (inserta markdown)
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
- 40 post_visibility_unlisted — migración columna visibility + RLS + filtrar
  listados + habilitar radio Unlisted.
- 41 scheduled_publish — control de fecha + published_at futura + policy RLS
  published_at<=now() + filtrado de listados.
- 42 cover_image_upload — Supabase Storage bucket + RLS + drag-and-drop real +
  next.config remotePatterns.
