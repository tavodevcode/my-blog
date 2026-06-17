import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { PublishDatePicker } from './publish-date-picker'

// Wrapper controlado: el componente es controlado (igual que en write-editor),
// así que el test mantiene el value en estado y expone el último value emitido.
function Harness ({ initialValue = '', onValue }: { initialValue?: string, onValue?: (value: string) => void }) {
  const [value, setValue] = useState(initialValue)
  return (
    <PublishDatePicker
      value={value}
      onChange={(next) => {
        setValue(next)
        onValue?.(next)
      }}
    />
  )
}

function setupUser () {
  return userEvent.setup()
}

function openCalendar (user: ReturnType<typeof setupUser>) {
  return user.click(screen.getByRole('button', { name: 'Publish date' }))
}

describe('PublishDatePicker', () => {
  // El calendario depende de "hoy": se fija SOLO Date (toFake: ['Date']) para
  // asertar mes/nav/today sin depender del reloj del runner. Importante: NO se
  // fakean setTimeout/microtasks, así userEvent corre con sus timers reales (con
  // fake timers globales userEvent se cuelga).
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 5, 16, 12, 0, 0)) // 16 June 2026, local
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('arranca en "Publish now" con publishAt vacío y la ayuda "Publishes now"', () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Publish date' })
    expect(trigger).toHaveTextContent('Publish now')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    // El campo del form mantiene el name del contrato y arranca vacío.
    const hidden = document.querySelector('input[name="publishAt"]')
    expect(hidden).toHaveValue('')
    expect(screen.getByText('Publishes now')).toBeInTheDocument()
  })

  it('abre un popover (role dialog) con el grid del mes actual al activar el trigger', async () => {
    const user = setupUser()
    render(<Harness />)
    await openCalendar(user)

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'June 2026' })).toBeInTheDocument()
    expect(within(dialog).getByRole('grid', { name: 'June 2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publish date' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('navega entre meses con Prev/Next sin tocar el value del form', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    render(<Harness onValue={onValue} />)
    await openCalendar(user)

    await user.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('heading', { name: 'July 2026' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(screen.getByRole('heading', { name: 'May 2026' })).toBeInTheDocument()

    // Navegar NO confirma nada: el publishAt sigue intacto.
    expect(onValue).not.toHaveBeenCalled()
    expect(document.querySelector('input[name="publishAt"]')).toHaveValue('')
  })

  it('elegir un día y pulsar "Set date" emite publishAt YYYY-MM-DDTHH:mm local (09:00 por defecto)', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    render(<Harness onValue={onValue} />)
    await openCalendar(user)

    await user.click(screen.getByRole('button', { name: 'June 20, 2026' }))
    await user.click(screen.getByRole('button', { name: 'Set date' }))

    expect(onValue).toHaveBeenLastCalledWith('2026-06-20T09:00')
    expect(document.querySelector('input[name="publishAt"]')).toHaveValue('2026-06-20T09:00')
    // El popover se cierra al confirmar.
    expect(screen.queryByRole('dialog')).toBeNull()
    // El trigger muestra la fecha legible y la ayuda pasa a "Scheduled for later".
    expect(screen.getByRole('button', { name: 'Publish date' })).toHaveTextContent('June 20, 2026')
    expect(screen.getByText('Scheduled for later')).toBeInTheDocument()
  })

  it('respeta la hora elegida en el control TIME al confirmar', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    render(<Harness onValue={onValue} />)
    await openCalendar(user)

    await user.click(screen.getByRole('button', { name: 'June 20, 2026' }))
    const time = screen.getByLabelText('Publish time')
    await user.clear(time)
    await user.type(time, '18:45')
    await user.click(screen.getByRole('button', { name: 'Set date' }))

    expect(onValue).toHaveBeenLastCalledWith('2026-06-20T18:45')
  })

  it('"Today" selecciona el día de hoy en el grid (navegando de vuelta si hace falta)', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    render(<Harness onValue={onValue} />)
    await openCalendar(user)

    // Alejarse del mes actual y volver con "Today".
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    await user.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('heading', { name: 'June 2026' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Set date' }))
    expect(onValue).toHaveBeenLastCalledWith('2026-06-16T09:00')
  })

  it('"Publish now" desde el popover limpia publishAt y vuelve a "Publish now"', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    render(<Harness initialValue='2026-06-20T09:00' onValue={onValue} />)
    // Arranca programado.
    expect(screen.getByRole('button', { name: 'Publish date' })).toHaveTextContent('June 20, 2026')

    await openCalendar(user)
    await user.click(screen.getByRole('button', { name: 'Publish now' }))

    expect(onValue).toHaveBeenLastCalledWith('')
    expect(document.querySelector('input[name="publishAt"]')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Publish date' })).toHaveTextContent('Publish now')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('precarga el value programado: abre el calendario en su mes con el día marcado', async () => {
    const user = setupUser()
    render(<Harness initialValue='2026-09-03T07:15' />)
    await openCalendar(user)

    expect(screen.getByRole('heading', { name: 'September 2026' })).toBeInTheDocument()
    // El día programado queda marcado (aria-pressed) y la hora precargada.
    expect(screen.getByRole('button', { name: 'September 3, 2026' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Publish time')).toHaveValue('07:15')
  })

  it('Esc cierra el popover y devuelve el foco al trigger', async () => {
    const user = setupUser()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Publish date' })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})

// axe-core usa timers/microtasks propios: corre con timers REALES (sin el
// vi.useFakeTimers del describe de arriba) para no colgarse.
describe('PublishDatePicker · a11y (axe)', () => {
  it('no tiene violaciones axe ni cerrado ni con el popover abierto', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)
    expect(await axe(container)).toHaveNoViolations()

    await user.click(screen.getByRole('button', { name: 'Publish date' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
