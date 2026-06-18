import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { renderWithIntl } from '@/test/render-intl'
import { PublishDatePicker } from './publish-date-picker'

// Wrapper controlado: el componente es controlado (igual que en write-editor),
// así que el test mantiene el value en estado y expone el último value emitido.
// i18n (f57): los tests corren en el locale por defecto (es), así que los labels
// y las fechas largas están en español ("junio de 2026", "20 de junio de 2026").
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
  return user.click(screen.getByRole('button', { name: 'Fecha de publicación' }))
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

  it('arranca en "Publicar ahora" con publishAt vacío y la ayuda "Se publica ahora"', () => {
    renderWithIntl(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Fecha de publicación' })
    expect(trigger).toHaveTextContent('Publicar ahora')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    // El campo del form mantiene el name del contrato y arranca vacío.
    const hidden = document.querySelector('input[name="publishAt"]')
    expect(hidden).toHaveValue('')
    expect(screen.getByText('Se publica ahora')).toBeInTheDocument()
  })

  it('abre un popover (role dialog) con el grid del mes actual al activar el trigger', async () => {
    const user = setupUser()
    renderWithIntl(<Harness />)
    await openCalendar(user)

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'junio de 2026' })).toBeInTheDocument()
    expect(within(dialog).getByRole('grid', { name: 'junio de 2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fecha de publicación' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('navega entre meses con Prev/Next sin tocar el value del form', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    renderWithIntl(<Harness onValue={onValue} />)
    await openCalendar(user)

    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(screen.getByRole('heading', { name: 'julio de 2026' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mes anterior' }))
    await user.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(screen.getByRole('heading', { name: 'mayo de 2026' })).toBeInTheDocument()

    // Navegar NO confirma nada: el publishAt sigue intacto.
    expect(onValue).not.toHaveBeenCalled()
    expect(document.querySelector('input[name="publishAt"]')).toHaveValue('')
  })

  it('elegir un día y pulsar "Fijar fecha" emite publishAt YYYY-MM-DDTHH:mm local (09:00 por defecto)', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    renderWithIntl(<Harness onValue={onValue} />)
    await openCalendar(user)

    await user.click(screen.getByRole('button', { name: '20 de junio de 2026' }))
    await user.click(screen.getByRole('button', { name: 'Fijar fecha' }))

    expect(onValue).toHaveBeenLastCalledWith('2026-06-20T09:00')
    expect(document.querySelector('input[name="publishAt"]')).toHaveValue('2026-06-20T09:00')
    // El popover se cierra al confirmar.
    expect(screen.queryByRole('dialog')).toBeNull()
    // El trigger muestra la fecha legible y la ayuda pasa a "Programada para más tarde".
    expect(screen.getByRole('button', { name: 'Fecha de publicación' })).toHaveTextContent('20 de junio de 2026')
    expect(screen.getByText('Programada para más tarde')).toBeInTheDocument()
  })

  it('respeta la hora elegida en el control TIME al confirmar', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    renderWithIntl(<Harness onValue={onValue} />)
    await openCalendar(user)

    await user.click(screen.getByRole('button', { name: '20 de junio de 2026' }))
    const time = screen.getByLabelText('Hora de publicación')
    await user.clear(time)
    await user.type(time, '18:45')
    await user.click(screen.getByRole('button', { name: 'Fijar fecha' }))

    expect(onValue).toHaveBeenLastCalledWith('2026-06-20T18:45')
  })

  it('"Hoy" selecciona el día de hoy en el grid (navegando de vuelta si hace falta)', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    renderWithIntl(<Harness onValue={onValue} />)
    await openCalendar(user)

    // Alejarse del mes actual y volver con "Hoy".
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(screen.getByRole('heading', { name: 'junio de 2026' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Fijar fecha' }))
    expect(onValue).toHaveBeenLastCalledWith('2026-06-16T09:00')
  })

  it('"Publicar ahora" desde el popover limpia publishAt y vuelve a "Publicar ahora"', async () => {
    const user = setupUser()
    const onValue = vi.fn()
    renderWithIntl(<Harness initialValue='2026-06-20T09:00' onValue={onValue} />)
    // Arranca programado.
    expect(screen.getByRole('button', { name: 'Fecha de publicación' })).toHaveTextContent('20 de junio de 2026')

    await openCalendar(user)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publicar ahora' }))

    expect(onValue).toHaveBeenLastCalledWith('')
    expect(document.querySelector('input[name="publishAt"]')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Fecha de publicación' })).toHaveTextContent('Publicar ahora')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('precarga el value programado: abre el calendario en su mes con el día marcado', async () => {
    const user = setupUser()
    renderWithIntl(<Harness initialValue='2026-09-03T07:15' />)
    await openCalendar(user)

    expect(screen.getByRole('heading', { name: 'septiembre de 2026' })).toBeInTheDocument()
    // El día programado queda marcado (aria-pressed) y la hora precargada.
    expect(screen.getByRole('button', { name: '3 de septiembre de 2026' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Hora de publicación')).toHaveValue('07:15')
  })

  it('Esc cierra el popover y devuelve el foco al trigger', async () => {
    const user = setupUser()
    renderWithIntl(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Fecha de publicación' })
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
    const { container } = renderWithIntl(<Harness />)
    expect(await axe(container)).toHaveNoViolations()

    await user.click(screen.getByRole('button', { name: 'Fecha de publicación' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
