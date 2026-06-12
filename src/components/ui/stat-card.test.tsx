import { render, screen } from '@testing-library/react'
import { Feather } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { StatCard } from './stat-card'

describe('StatCard', () => {
  it('muestra el número Playfair 36/700 formateado con separador de miles', () => {
    render(
      <StatCard
        value={12418}
        label='claps received'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    const value = screen.getByText('12,418')
    expect(value).toHaveClass('font-heading', 'text-4xl', 'font-bold', 'text-text-primary')
  })

  it('label Geist 13 secondary y delta Geist 12 accent cuando se aporta', () => {
    render(
      <StatCard
        value={3}
        label='stories published'
        delta='2 drafts in progress'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    expect(screen.getByText('stories published')).toHaveClass(
      'font-caption', 'text-[13px]', 'text-text-secondary'
    )
    expect(screen.getByText('2 drafts in progress')).toHaveClass(
      'font-caption', 'text-xs', 'text-accent-primary'
    )
  })

  it('sin delta no renderiza una línea vacía (cero datos inventados)', () => {
    const { container } = render(
      <StatCard
        value={0}
        label='bookmarks received'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    expect(container.querySelectorAll('article > span')).toHaveLength(1)
  })

  it('es la card del diseño: surface-card con grano, radius-xl y sombra doble', () => {
    render(
      <StatCard
        value={1}
        label='stories published'
        icon={<Feather aria-hidden='true' className='h-5 w-5' />}
      />
    )
    const card = screen.getByRole('article')
    expect(card).toHaveClass('bg-surface-card', 'rounded-xl', 'shadow-featured')
  })
})
