// Result Count de /search (LA8cn/FKUgJ): "N stories · N authors · N topics
// match “{q}”" mostrando solo las partes con resultados, con singular/plural
// correctos; sin resultados → "Nothing matches “{q}” — yet"; sin query →
// invitación sobria. Util pura para testear la gramática sin montar la page.

export interface SearchCounts {
  stories: number
  authors: number
  topics: number
}

const EMPTY_QUERY_LINE = 'Search stories, authors and topics across gusblog.'

function countPart (count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular.replace(/y$/, 'ie')}s`}`
}

export function searchSummaryLine (query: string, counts: SearchCounts): string {
  if (query === '') return EMPTY_QUERY_LINE

  const parts = [
    [counts.stories, 'story'],
    [counts.authors, 'author'],
    [counts.topics, 'topic'],
  ] as const

  const present = parts
    .filter(([count]) => count > 0)
    .map(([count, singular]) => countPart(count, singular))

  if (present.length === 0) return `Nothing matches “${query}” — yet`

  // El verbo concuerda con el sujeto compuesto: solo es singular cuando hay
  // una única parte con un único resultado ("1 topic matches …").
  const singularSubject = present.length === 1 && present[0].startsWith('1 ')
  const verb = singularSubject ? 'matches' : 'match'
  return `${present.join(' · ')} ${verb} “${query}”`
}
