import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { AuthorAboutCard } from './author-about-card'

const TOPICS = [
  { name: 'Nature', slug: 'nature' },
  { name: 'Essays', slug: 'essays' },
]

describe('AuthorAboutCard', () => {
  it('muestra "Acerca de {nombre}" como h2 Playfair y la fila Joined real', () => {
    renderWithIntl(<AuthorAboutCard name='Maya Linde' joinedAt='2024-03-12T10:30:00Z' topics={TOPICS} />)
    expect(
      screen.getByRole('heading', { level: 2, name: 'Acerca de Maya Linde' })
    ).toHaveClass('font-heading', 'font-bold')
    expect(screen.getByText('Se unió en marzo de 2024')).toHaveClass('font-caption')
  })

  it('no inventa filas de location ni website (no existen en el esquema)', () => {
    renderWithIntl(<AuthorAboutCard name='Maya Linde' joinedAt='2024-03-12T10:30:00Z' topics={TOPICS} />)
    expect(screen.queryByText(/Shetland|location/i)).toBeNull()
    expect(screen.queryByText(/\.blog|http/)).toBeNull()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('WRITES ABOUT lista los topics reales como TagPills', () => {
    renderWithIntl(<AuthorAboutCard name='Maya Linde' joinedAt='2024-03-12T10:30:00Z' topics={TOPICS} />)
    expect(screen.getByText('ESCRIBE SOBRE')).toHaveClass('text-text-muted')
    expect(screen.getByText('Nature')).toBeInTheDocument()
    expect(screen.getByText('Essays')).toBeInTheDocument()
  })

  it('sin topics omite el bloque WRITES ABOUT completo', () => {
    renderWithIntl(<AuthorAboutCard name='Maya Linde' joinedAt='2024-03-12T10:30:00Z' topics={[]} />)
    expect(screen.queryByText('ESCRIBE SOBRE')).toBeNull()
  })

  it('el postcard plate es decorativo: imagen oculta a AT y caption Geist 11', () => {
    const { container } = renderWithIntl(
      <AuthorAboutCard name='Maya Linde' joinedAt='2024-03-12T10:30:00Z' topics={TOPICS} />
    )
    const image = container.querySelector('figure img')
    expect(image).toHaveAttribute('alt', '')
    expect(image).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Postal de la excursión de campo de este mes')).toHaveClass(
      'font-caption', 'text-[11px]', 'text-text-muted'
    )
    expect(container.querySelector('figure > div')).toHaveClass(
      'h-[170px]', 'rounded-lg', 'rotate-[1.5deg]', 'border-crayon', 'shadow-crayon'
    )
  })
})
