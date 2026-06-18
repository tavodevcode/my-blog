import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import type { Topic } from '@/lib/queries/get-topics'

import { TopicTagPicker } from './topic-tag-picker'

function makeTopic (n: number, name: string): Topic {
  return {
    id: `00000000-0000-4000-a000-00000000000${n}`,
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    description: `Sobre ${name}`,
  }
}

const TOPICS = [makeTopic(1, 'Essays'), makeTopic(2, 'Food'), makeTopic(3, 'City life')]

describe('TopicTagPicker', () => {
  it('muestra una pill por topic seleccionado, quitables por botón accesible', () => {
    renderWithIntl(
      <TopicTagPicker topics={TOPICS} selected={[TOPICS[1], TOPICS[2]]} onAdd={vi.fn()} onRemove={vi.fn()} />
    )
    expect(screen.getByRole('button', { name: 'Quitar la etiqueta Food' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar la etiqueta City life' })).toBeInTheDocument()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('"Añadir etiqueta" abre la lista solo con los topics NO seleccionados', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <TopicTagPicker topics={TOPICS} selected={[TOPICS[0]]} onAdd={vi.fn()} onRemove={vi.fn()} />
    )

    await user.click(screen.getByRole('button', { name: 'Añadir etiqueta' }))

    const menu = screen.getByRole('menu', { name: 'Etiquetas disponibles' })
    expect(within(menu).getAllByRole('menuitem')).toHaveLength(2)
    expect(within(menu).queryByRole('menuitem', { name: 'Essays' })).toBeNull()
  })

  it('elegir un topic de la lista llama a onAdd y cierra el menú', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    renderWithIntl(<TopicTagPicker topics={TOPICS} selected={[]} onAdd={onAdd} onRemove={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Añadir etiqueta' }))
    await user.click(screen.getByRole('menuitem', { name: 'Food' }))

    expect(onAdd).toHaveBeenCalledWith(TOPICS[1])
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('quitar una pill llama a onRemove con el id del topic', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    renderWithIntl(<TopicTagPicker topics={TOPICS} selected={[TOPICS[0]]} onAdd={vi.fn()} onRemove={onRemove} />)

    await user.click(screen.getByRole('button', { name: 'Quitar la etiqueta Essays' }))
    expect(onRemove).toHaveBeenCalledWith(TOPICS[0].id)
  })

  it('con todos los topics seleccionados no ofrece "Añadir etiqueta"', () => {
    renderWithIntl(<TopicTagPicker topics={TOPICS} selected={TOPICS} onAdd={vi.fn()} onRemove={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Añadir etiqueta' })).toBeNull()
  })
})
