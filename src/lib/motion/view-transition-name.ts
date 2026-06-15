import type { CSSProperties } from 'react'

// Nombres de elemento compartido para la View Transitions API (feature 25).
// Cada nombre se deriva del slug/username de la entidad y NO de su posición,
// de modo que el mismo elemento (cover, título, avatar, crest) recibe el
// mismo `view-transition-name` en la ruta de origen y en la de destino y el
// navegador lo morfea en vez de hacer crossfade.
//
// Unicidad: un `view-transition-name` debe ser único en el documento en cada
// instante. Los slugs de post/topic y los usernames de autor son únicos por
// entidad, así que dos cards de posts/topics/autores DISTINTOS nunca colisionan.
// La responsabilidad de no repetir la MISMA entidad con el MISMO grupo en una
// página es del caller (p. ej. el avatar de autor solo se nombra en las cards
// de autor —un autor por card— y en el perfil, nunca en las cards del feed
// donde un autor puede repetirse).

// `view-transition-name` debe ser un <custom-ident> CSS: empezar por letra y
// contener solo [A-Za-z0-9_-]. El prefijo garantiza el inicio por letra; los
// slugs/usernames del seed ya son kebab/alfa-numéricos, pero saneamos por si
// llegan caracteres no válidos.
function sanitizeIdent (value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, '-')
}

const GROUPS = {
  postCover: 'post-cover',
  postTitle: 'post-title',
  authorAvatar: 'author-avatar',
  topicCrest: 'topic-crest',
  topicTitle: 'topic-title',
} as const

export type SharedElementGroup = keyof typeof GROUPS

export function viewTransitionName (group: SharedElementGroup, id: string): string {
  return `${GROUPS[group]}-${sanitizeIdent(id)}`
}

// Helper de estilo inline: `view-transition-name` no es un color, así que se
// pasa por `style` sin afectar el check de cero-hex. La propiedad no está en
// el tipo CSSProperties de React todavía: cast puntual (mismo patrón que las
// CSS custom properties de avatar.tsx).
export function sharedElementStyle (group: SharedElementGroup, id: string): CSSProperties {
  return { viewTransitionName: viewTransitionName(group, id) } as CSSProperties
}
