// Derivaciones puras de la Topic Page (f13) sobre los posts que YA carga
// getTopicWithPosts (autor, topics y clapTotal viajan en cada post).
// Composición justificada en progress/impl_topic_page.md: cero round-trips
// extra a la DB — los datos reales están en memoria y las funciones quedan
// testeables en unit (las queries siguen cubiertas por su int test).

export interface TopicRef {
  name: string
  slug: string
}

export interface TopicStats {
  /** Posts published del topic. */
  stories: number
  /** Autores distintos entre esos posts. */
  writers: number
}

// Stats reales del Topic Header (frame G1iXn). El diseño trae followers,
// pero no hay tabla follows: "N stories · N writers", ambos de la DB.
export function countTopicStats (
  posts: Array<{ author: { username: string } }>
): TopicStats {
  const writers = new Set(posts.map((post) => post.author.username))
  return { stories: posts.length, writers: writers.size }
}

const RELATED_LIMIT = 4

// RELATED reales por co-ocurrencia vía post_topics: topics que comparten
// posts con el actual, los que más comparten primero (empate alfabético).
export function selectRelatedTopics (
  posts: Array<{ topics: TopicRef[] }>,
  currentSlug: string,
  limit: number = RELATED_LIMIT
): TopicRef[] {
  const shared = new Map<string, { topic: TopicRef, count: number }>()
  for (const post of posts) {
    for (const topic of post.topics) {
      if (topic.slug === currentSlug) continue
      const entry = shared.get(topic.slug) ?? { topic, count: 0 }
      entry.count += 1
      shared.set(topic.slug, entry)
    }
  }

  return [...shared.values()]
    .sort((a, b) => b.count - a.count || a.topic.name.localeCompare(b.topic.name))
    .slice(0, limit)
    .map((entry) => entry.topic)
}

export interface TopicSpotlight<T> {
  /** El post con más claps del topic (empate: el más reciente). */
  featured: T | null
  /** El resto, por claps desc (Trending real) sin duplicar el featured. */
  trending: T[]
}

// Featured + orden del grid coherentes con el tab activo "Trending":
// claps desc, desempate published_at desc.
export function splitTopicSpotlight<
  T extends { clapTotal: number, published_at: string | null }
> (posts: T[]): TopicSpotlight<T> {
  const byClaps = [...posts].sort(
    (a, b) =>
      b.clapTotal - a.clapTotal ||
      (b.published_at ?? '').localeCompare(a.published_at ?? '')
  )
  return { featured: byClaps[0] ?? null, trending: byClaps.slice(1) }
}
