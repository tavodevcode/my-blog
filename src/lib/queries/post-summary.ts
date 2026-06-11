// Fragmento de select compartido por las queries de listados de posts.
// Mantiene un único shape de "post card": post + autor + topics (vía la
// tabla puente post_topics, que PostgREST resuelve automáticamente).
// El hint !posts_author_id_fkey desambigua el embed de profiles: sin él,
// PostgREST también considera las rutas m2m vía claps y bookmarks.
export const POST_SUMMARY_SELECT =
  'id, title, slug, excerpt, cover_image, published_at, author:profiles!posts_author_id_fkey (username, name, avatar_url), topics (name, slug)'
