// Selección de "More stories like this" del Article Reader (frame b7LwnQ):
// los posts published más recientes que comparten el primer topic del post
// actual (excluyéndolo) y, si no llegan a `count`, relleno con los más
// recientes del feed sin duplicar. Util pura: la page le pasa los listados
// ya cargados por lib/queries (getTopicWithPosts, getFeedPosts), que vienen
// ordenados por published_at desc.

const DEFAULT_RELATED_COUNT = 3

export function selectRelatedPosts<T extends { slug: string }> (
  topicPosts: T[],
  feedPosts: T[],
  currentSlug: string,
  count = DEFAULT_RELATED_COUNT
): T[] {
  const related: T[] = []
  const seen = new Set([currentSlug])

  for (const post of [...topicPosts, ...feedPosts]) {
    if (related.length >= count) break
    if (seen.has(post.slug)) continue
    seen.add(post.slug)
    related.push(post)
  }

  return related
}
