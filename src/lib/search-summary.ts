import type { CardsTranslator } from '@/lib/saved-date'

// Result Count de /search (LA8cn/FKUgJ): "N historias · N autores · N temas
// coinciden con «{q}»" mostrando solo las partes con resultados, con
// singular/plural correctos; sin resultados → "Nada coincide con «{q}» — todavía";
// sin query → invitación sobria. Util pura para testear la gramática sin montar
// la page.
//
// i18n (feature 57): el texto sale de mensajes ICU (namespaces `states.search`
// para el patrón/verbo y `cards` para los plurales de cada parte). Recibe ambos
// traductores; sigue siendo pura (el caller resuelve `t`/`tCards`).

export interface SearchCounts {
  stories: number
  authors: number
  topics: number
}

// Subconjunto de la firma de un traductor next-intl (igual que CardsTranslator).
export type SearchTranslator = CardsTranslator

export function searchSummaryLine (
  query: string,
  counts: SearchCounts,
  t: SearchTranslator,
  tCards: CardsTranslator
): string {
  if (query === '') return t('summaryEmpty')

  const parts = [
    [counts.stories, 'stories'],
    [counts.authors, 'authors'],
    [counts.topics, 'topics'],
  ] as const

  const present = parts
    .filter(([count]) => count > 0)
    .map(([count, key]) => tCards(key, { count }))

  if (present.length === 0) return t('summaryNothing', { query })

  // El verbo concuerda con el sujeto compuesto: solo es singular cuando hay
  // una única parte con un único resultado ("1 tema coincide …"). Se codifica
  // con un `count` sintético (1 = singular, 2 = plural) para el plural ICU.
  const singularSubject =
    present.length === 1 &&
    (counts.stories === 1 || counts.authors === 1 || counts.topics === 1)
  return t('summaryMatch', {
    parts: present.join(' · '),
    query,
    count: singularSubject ? 1 : 2,
  })
}
