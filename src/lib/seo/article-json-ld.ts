import { absoluteUrl, SITE_NAME } from '@/lib/site'

// Datos mínimos necesarios para construir el schema.org Article del post.
// Se desacopla del shape de la query (PostDetail) para que la util sea pura
// y testeable de forma aislada.
export interface ArticleJsonLdInput {
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  publishedAt: string | null
  author: { name: string, username: string }
  /** Locale activo del documento (feature 57): emite schema.org inLanguage. */
  locale: string
}

// Subconjunto tipado de schema.org/Article que renderizamos en el post. No
// usamos `any`: el objeto es controlado y se serializa con JSON.stringify, por
// lo que el <script> no inyecta HTML (solo cuidamos el cierre `</script>` en
// el componente que lo renderiza).
export interface ArticleJsonLd {
  '@context': 'https://schema.org'
  '@type': 'Article'
  headline: string
  inLanguage: string
  description?: string
  image?: string
  datePublished?: string
  author: {
    '@type': 'Person'
    name: string
    url: string
  }
  publisher: {
    '@type': 'Organization'
    name: string
  }
  mainEntityOfPage: {
    '@type': 'WebPage'
    '@id': string
  }
}

export function buildArticleJsonLd (input: ArticleJsonLdInput): ArticleJsonLd {
  const url = absoluteUrl(`/post/${input.slug}`)

  const jsonLd: ArticleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    inLanguage: input.locale,
    author: {
      '@type': 'Person',
      name: input.author.name,
      url: absoluteUrl(`/author/${input.author.username}`),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
  }

  if (input.excerpt !== null) jsonLd.description = input.excerpt
  if (input.coverImage !== null) jsonLd.image = absoluteUrl(input.coverImage)
  if (input.publishedAt !== null) jsonLd.datePublished = input.publishedAt

  return jsonLd
}
