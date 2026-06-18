import { screen } from '@testing-library/react'
import { Feather } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { StatCard } from './stat-card'

describe('StatCard', () => {
  it('formatea el número por locale (es: separador de miles ".")', () => {
    renderWithIntl(
      <StatCard
        value={12418}
        label='aplausos recibidos'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />,
      { locale: 'es' }
    )
    const value = screen.getByText('12.418')
    expect(value).toHaveClass('font-heading', 'text-4xl', 'font-bold', 'text-text-primary')
  })

  it('formatea el número por locale (en: separador de miles ",")', () => {
    renderWithIntl(
      <StatCard
        value={12418}
        label='claps received'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />,
      { locale: 'en' }
    )
    // El mismo valor cambia de separador según el locale: prueba de que NO está
    // hardcodeado a 'en-US' (regresión que el test anterior enmascaraba).
    expect(screen.getByText('12,418')).toBeInTheDocument()
    expect(screen.queryByText('12.418')).not.toBeInTheDocument()
  })

  it('label Geist 13 secondary y delta Geist 12 accent cuando se aporta', () => {
    renderWithIntl(
      <StatCard
        value={3}
        label='historias publicadas'
        delta='2 borradores en curso'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    expect(screen.getByText('historias publicadas')).toHaveClass(
      'font-caption', 'text-[13px]', 'text-text-secondary'
    )
    expect(screen.getByText('2 borradores en curso')).toHaveClass(
      'font-caption', 'text-xs', 'text-accent-text'
    )
  })

  it('sin delta no renderiza una línea vacía (cero datos inventados)', () => {
    const { container } = renderWithIntl(
      <StatCard
        value={0}
        label='guardados recibidos'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    expect(container.querySelectorAll('article > span')).toHaveLength(1)
  })

  it('es la card del diseño: surface-card con grano, radius-xl y sombra doble', () => {
    renderWithIntl(
      <StatCard
        value={1}
        label='historias publicadas'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    const card = screen.getByRole('article')
    expect(card).toHaveClass('bg-surface-card', 'rounded-xl', 'shadow-featured')
  })
})
