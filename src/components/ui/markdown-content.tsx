import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

// Render markdown SEGURO del cuerpo de un post (feature 39). react-markdown
// NO interpreta HTML crudo (no se habilita rehype-raw): un `<script>` en el
// contenido queda como TEXTO, nunca como elemento ejecutable. remark-gfm añade
// listas de tareas, tablas y autolinks de GitHub-flavored markdown.
//
// El mapeo de elementos reproduce la tipografía del Article Body de b7LwnQ:
// párrafos Inter 17/1.7 text-secondary, headings Playfair, links accent-text.
// Los posts del seed son texto plano: markdown degrada cada bloque separado
// por línea en blanco a un <p>, así que se renderizan igual de bien.

// Links externos abren en pestaña nueva con rel de seguridad; los relativos
// (mismo sitio) se quedan en la pestaña actual.
function isExternalHref (href: string | undefined): boolean {
  return href !== undefined && /^https?:\/\//i.test(href)
}

const COMPONENTS: Components = {
  p: ({ children }) => (
    <p className='font-body text-[17px] leading-[1.7] text-text-secondary max-md:text-base'>
      {children}
    </p>
  ),
  h1: ({ children }) => (
    <h2 className='font-heading text-3xl font-bold leading-[1.2] text-text-primary max-md:text-2xl'>
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h2 className='font-heading text-2xl font-bold leading-[1.25] text-text-primary max-md:text-xl'>
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className='font-heading text-xl font-bold leading-[1.3] text-text-primary max-md:text-lg'>
      {children}
    </h3>
  ),
  strong: ({ children }) => (
    <strong className='font-semibold text-text-primary'>{children}</strong>
  ),
  em: ({ children }) => <em className='italic'>{children}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      className='font-medium text-accent-text underline underline-offset-2'
      {...(isExternalHref(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className='border-l-[3px] border-accent-primary pl-5 font-body text-[17px] italic leading-[1.7] text-text-secondary max-md:text-base'>
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className='list-disc space-y-2 pl-6 font-body text-[17px] leading-[1.7] text-text-secondary max-md:text-base'>
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className='list-decimal space-y-2 pl-6 font-body text-[17px] leading-[1.7] text-text-secondary max-md:text-base'>
      {children}
    </ol>
  ),
  li: ({ children }) => <li className='pl-1'>{children}</li>,
  code: ({ children }) => (
    <code className='rounded-md bg-surface-secondary px-1.5 py-0.5 font-caption text-[15px] text-text-primary'>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className='overflow-x-auto rounded-lg bg-surface-secondary p-4 font-caption text-[15px] leading-[1.6] text-text-primary [&_code]:bg-transparent [&_code]:p-0'>
      {children}
    </pre>
  ),
  img: ({ src, alt }) => (
    // <img> plano (no next/image): el markdown puede traer URLs externas
    // arbitrarias y next/image exige whitelist de dominios. loading=lazy evita
    // descargar imágenes fuera de viewport.
    typeof src === 'string'
      ? (
        // eslint-disable-next-line @next/next/no-img-element -- next/image exige whitelist de dominios; el markdown trae URLs externas arbitrarias.
        <img
          src={src}
          alt={alt ?? ''}
          loading='lazy'
          className='w-full rounded-xl shadow-featured'
        />
        )
      : null
  ),
  hr: () => <hr className='border-t border-border-subtle' />,
}

export interface MarkdownContentProps {
  /** Cuerpo del post en markdown (o texto plano del seed). */
  content: string
  /** Clases del contenedor (gap entre bloques, ancho). */
  className?: string
}

export function MarkdownContent ({ content, className = '' }: MarkdownContentProps) {
  return (
    <div className={`flex flex-col gap-7 max-md:gap-5 ${className}`.trim()}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
