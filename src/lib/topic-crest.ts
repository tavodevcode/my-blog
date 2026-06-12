// Crest decorativo del Topic Header (frame G1iXn): la tabla topics no tiene
// imagen, así que el crest se elige DETERMINISTA por hash del slug sobre una
// lista fija de ilustraciones de public/images — mismo topic, misma imagen
// siempre (decisión registrada en progress/explore_topic_page.md). Es
// decorativo: el caller lo renderiza con aria-hidden.

const CREST_IMAGES = [
  '/images/generated-1781129325239.png',
  '/images/generated-1781129398113.png',
  '/images/generated-1781129399738.png',
  '/images/generated-1781129414088.png',
  '/images/generated-1781129420275.png',
  '/images/generated-1781129450344.png',
  '/images/generated-1781129469888.png',
  '/images/generated-1781129510542.png',
  '/images/generated-1781129558550.png',
] as const

export function topicCrestImage (slug: string): string {
  let hash = 0
  for (let index = 0; index < slug.length; index++) {
    hash = (hash * 31 + slug.charCodeAt(index)) >>> 0
  }
  return CREST_IMAGES[hash % CREST_IMAGES.length]
}
