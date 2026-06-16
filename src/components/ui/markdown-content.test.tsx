import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MarkdownContent } from './markdown-content'

describe('MarkdownContent', () => {
  it('renderiza negrita, cursiva y código inline con la tipografía del diseño', () => {
    render(<MarkdownContent content='Texto con **negrita**, *cursiva* y `código`.' />)
    expect(screen.getByText('negrita').tagName).toBe('STRONG')
    expect(screen.getByText('negrita')).toHaveClass('font-semibold', 'text-text-primary')
    expect(screen.getByText('cursiva').tagName).toBe('EM')
    expect(screen.getByText('código').tagName).toBe('CODE')
  })

  it('renderiza citas como blockquote', () => {
    const { container } = render(<MarkdownContent content='> una cita memorable' />)
    const quote = container.querySelector('blockquote')
    expect(quote).not.toBeNull()
    expect(quote).toHaveTextContent('una cita memorable')
    expect(quote).toHaveClass('border-l-[3px]', 'border-accent-primary')
  })

  it('renderiza listas como ul/li', () => {
    const { container } = render(<MarkdownContent content={'- uno\n- dos\n- tres'} />)
    expect(container.querySelector('ul')).toHaveClass('list-disc')
    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('uno')
  })

  it('renderiza links con el estilo de link del diseño y rel seguro en externos', () => {
    render(<MarkdownContent content='Visita [gusblog](https://example.com).' />)
    const link = screen.getByRole('link', { name: 'gusblog' })
    expect(link).toHaveAttribute('href', 'https://example.com')
    expect(link).toHaveClass('text-accent-text', 'underline')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('un link relativo no abre en pestaña nueva', () => {
    render(<MarkdownContent content='Ver [el post](/post/algo).' />)
    const link = screen.getByRole('link', { name: 'el post' })
    expect(link).not.toHaveAttribute('target')
  })

  it('renderiza imágenes con <img> plano, alt y carga diferida', () => {
    render(<MarkdownContent content='![un faro](https://example.com/faro.png)' />)
    const img = screen.getByRole('img', { name: 'un faro' })
    expect(img).toHaveAttribute('src', 'https://example.com/faro.png')
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('renderiza bloques de código (fence) como pre>code', () => {
    const { container } = render(<MarkdownContent content={'```\nconst x = 1\n```'} />)
    const pre = container.querySelector('pre')
    expect(pre).not.toBeNull()
    expect(pre?.querySelector('code')).toHaveTextContent('const x = 1')
  })

  it('renderiza encabezados markdown como headings Playfair', () => {
    render(<MarkdownContent content={'## Sección\n\npárrafo'} />)
    expect(screen.getByRole('heading', { name: 'Sección' })).toHaveClass('font-heading')
  })

  it('degrada texto plano del seed a párrafos Inter 17/1.7 separados por línea en blanco', () => {
    render(<MarkdownContent content={'Primer párrafo del seed.\n\nSegundo párrafo del seed.'} />)
    const first = screen.getByText('Primer párrafo del seed.')
    expect(first.tagName).toBe('P')
    expect(first).toHaveClass('font-body', 'text-[17px]', 'leading-[1.7]')
    expect(screen.getByText('Segundo párrafo del seed.')).toBeInTheDocument()
  })

  it('un <script> en el contenido NO produce un elemento script ejecutable', () => {
    const { container } = render(
      <MarkdownContent content='Hola <script>window.__pwned = true</script> mundo' />
    )
    // react-markdown sin rehype-raw NO interpreta HTML: el script queda como
    // texto, no como nodo <script> que el navegador ejecutaría.
    expect(container.querySelector('script')).toBeNull()
    expect(container.textContent).toContain('window.__pwned = true')
  })

  it('un onerror inline de imagen HTML cruda no sobrevive como atributo', () => {
    const { container } = render(
      <MarkdownContent content={'<img src=x onerror="alert(1)">'} />
    )
    // La etiqueta HTML cruda no se interpreta: ningún <img> con onerror.
    const img = container.querySelector('img[onerror]')
    expect(img).toBeNull()
  })
})
