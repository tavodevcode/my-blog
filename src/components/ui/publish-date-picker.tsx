'use client'

import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Sun } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import { CrayonCircle } from '@/components/ui/crayon-circle'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'

// Date Picker custom fiel al componente Pencil "Date Picker — Usage" (a4Ghe2) y
// al calendario reusable "Date Picker" (ixxBP): Trigger Field nA3FM en píldora
// (label PUBLISH DATE + icono calendar accent + valor + chevron) que abre un
// popover calendario (Cal Header mes/año con nav prev/next, Weekday Row, Cal Grid
// de días, Cal Divider, Cal Footer con "Publish now"/Set date). Reusa el sistema
// crayon ya existente (CrayonCircle para nav/día-seleccionado, CrayonFieldOutline
// para trigger/campo de hora) en vez de reinventar trazos. Cero hex: solo tokens.
//
// Sustituye el <input type="datetime-local"> de la f41 sin romper su contrato:
// produce el mismo campo del form name="publishAt" con value 'YYYY-MM-DDTHH:mm'
// en hora LOCAL (lo consume resolvePublishAt en posts-core.ts) vía un hidden, y
// conserva un trigger con aria-label localizado (forms.write.datePicker.trigger).
// La validación (now/futura/pasada-inválida) sigue VIVIENDO en el server
// (resolvePublishAt): el control solo emite el string (vacío = "Publish now").
// i18n (f57): labels desde forms.write.datePicker y fechas locale-aware (useLocale,
// sin 'en-US' hardcodeado).
//
// EXTENSIÓN fuera del .pen (el componente Pencil es solo-DÍA): un control de HORA
// compacto entre el Cal Divider y el Cal Footer, con tokens, para NO regresar la
// funcionalidad de la f41 (publishAt lleva hora). Default 09:00 local si se elige
// día sin tocar la hora — mismo criterio del UserMenu de la f37 (extensión
// coherente con el lenguaje visual del diseño).

export interface PublishDatePickerProps {
  /** publishAt controlado en write-editor: '' = "Publish now"; 'YYYY-MM-DDTHH:mm' local = programado. */
  value: string
  onChange: (value: string) => void
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const
const DEFAULT_TIME = '09:00'

interface DayParts {
  year: number
  month: number // 0-based, como Date.getMonth()
  day: number
}

const pad = (n: number): string => String(n).padStart(2, '0')

// 'YYYY-MM-DDTHH:mm' (hora local sin zona). Mismo formato que consumía el
// datetime-local: resolvePublishAt hace new Date(raw) y lo interpreta en la zona
// del servidor (mismo criterio que formatPostDate con published_at).
function toLocalValue (parts: DayParts, time: string): string {
  return `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}T${time}`
}

// Parsea el value controlado a sus partes. Tolera value vacío o malformado
// (devuelve null en day): el control nunca asume un formato que el server no vea.
function parseValue (value: string): { day: DayParts | null, time: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(value)
  if (match === null) return { day: null, time: DEFAULT_TIME }
  return {
    day: { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) },
    time: match[4],
  }
}

function sameDay (a: DayParts | null, b: DayParts | null): boolean {
  if (a === null || b === null) return false
  return a.year === b.year && a.month === b.month && a.day === b.day
}

// Fecha legible para el trigger cuando hay programado ("16 de junio de 2026" /
// "June 16, 2026"). Locale-aware (f57): el locale activo decide el formato; ya
// no se hardcodea 'en-US'.
function formatTriggerLabel (parts: DayParts, locale: string): string {
  return new Date(parts.year, parts.month, parts.day).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// "junio de 2026" / "June 2026" (Playfair) en la cabecera del calendario.
function formatMonthTitle (viewYear: number, viewMonth: number, locale: string): string {
  return new Date(viewYear, viewMonth, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
}

// Matriz de semanas (domingo primero). Las celdas null son los huecos antes del
// día 1 y después del último: en el grid se pintan como blanks no-focusables.
function buildWeeks (viewYear: number, viewMonth: number): Array<Array<number | null>> {
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const cells: Array<number | null> = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: Array<Array<number | null>> = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

// Botón circular de nav (Prev/Next): círculo 30 surface-input + borde crayon
// (CrayonFieldOutline estirado a círculo) + icono chevron text-secondary. Mismo
// recurso crayon del repo, no un trazo nuevo.
function NavButton ({ label, onClick, children }: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type='button'
      aria-label={label}
      onClick={onClick}
      className='relative flex h-[30px] w-[30px] items-center justify-center rounded-full bg-surface-input text-text-secondary'
    >
      <CrayonFieldOutline strokeWidth={1.2} />
      {children}
    </button>
  )
}

export function PublishDatePicker ({ value, onChange }: PublishDatePickerProps) {
  const t = useTranslations('forms.write.datePicker')
  const locale = useLocale()
  const { day: selectedDay } = parseValue(value)

  const [open, setOpen] = useState(false)
  // draftDay/draftTime son la selección PROVISIONAL del popover: solo se
  // confirman (escriben publishAt) al pulsar "Set date". Así "Today"/navegar no
  // tocan el form hasta confirmar, fiel a la semántica del Cal Footer del diseño.
  const [draftDay, setDraftDay] = useState<DayParts | null>(null)
  const [draftTime, setDraftTime] = useState(DEFAULT_TIME)
  const [viewMonth, setViewMonth] = useState(() => {
    const base = selectedDay ?? toToday()
    return { year: base.year, month: base.month }
  })

  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  // El h3 "Mes Año" titula el dialog (aria-labelledby) y el grid del calendario.
  const monthTitleId = useId()

  const today = toToday()
  const scheduled = selectedDay !== null

  // Esc cierra el popover y devuelve el foco al trigger (a11y: foco gestionado).
  // Click fuera también cierra (sin confirmar la selección provisional).
  useEffect(() => {
    if (!open) return
    function onKeyDown (event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        closeAndReturnFocus()
      }
    }
    function onPointerDown (event: PointerEvent) {
      const target = event.target as Node
      if (popoverRef.current?.contains(target) === true) return
      if (triggerRef.current?.contains(target) === true) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  function openPopover () {
    const parsed = parseValue(value)
    const base = parsed.day ?? today
    setDraftDay(parsed.day)
    setDraftTime(parsed.day !== null ? parsed.time : DEFAULT_TIME)
    setViewMonth({ year: base.year, month: base.month })
    setOpen(true)
  }

  function closeAndReturnFocus () {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function goToMonth (delta: number) {
    setViewMonth((current) => {
      const next = new Date(current.year, current.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  function selectDay (day: number) {
    setDraftDay({ year: viewMonth.year, month: viewMonth.month, day })
  }

  function goToday () {
    setViewMonth({ year: today.year, month: today.month })
    setDraftDay(today)
  }

  // "Set date" confirma: escribe publishAt 'YYYY-MM-DDTHH:mm' local y cierra. Si
  // no hay día provisional, equivale a "Publish now" (vacío).
  function confirm () {
    if (draftDay === null) {
      onChange('')
    } else {
      onChange(toLocalValue(draftDay, draftTime || DEFAULT_TIME))
    }
    closeAndReturnFocus()
  }

  // Vuelve a "Publish now": limpia publishAt y la selección provisional, cierra.
  function publishNow () {
    onChange('')
    setDraftDay(null)
    setDraftTime(DEFAULT_TIME)
    closeAndReturnFocus()
  }

  const weeks = buildWeeks(viewMonth.year, viewMonth.month)

  return (
    <div className='flex flex-col gap-2'>
      <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted'>
        {t('label')}
      </span>

      {/* Trigger Field (nA3FM): píldora radius-full surface-input, borde crayon,
          icono calendar accent + valor + chevron. Es el control localizable por
          aria-label="Publish date" (lo usan los tests y reemplaza el datetime-local). */}
      <div className='relative flex flex-col'>
        <button
          ref={triggerRef}
          type='button'
          aria-label={t('trigger')}
          aria-haspopup='dialog'
          aria-expanded={open}
          onClick={() => (open ? closeAndReturnFocus() : openPopover())}
          className='relative flex h-[46px] w-full items-center gap-2.5 rounded-full bg-surface-input px-[18px] text-left'
        >
          <CrayonFieldOutline strokeWidth={1.3} />
          <Calendar aria-hidden='true' className='h-4 w-4 shrink-0 text-accent-primary' />
          <span className='flex-1 truncate font-body text-sm text-text-primary'>
            {scheduled ? formatTriggerLabel(selectedDay, locale) : t('publishNow')}
          </span>
          <ChevronDown aria-hidden='true' className='h-4 w-4 shrink-0 text-text-muted' />
        </button>

        {open && (
          <div
            ref={popoverRef}
            role='dialog'
            aria-modal='false'
            aria-labelledby={monthTitleId}
            className='absolute left-0 top-[calc(100%+10px)] z-20 flex w-80 max-w-[calc(100vw-2.5rem)] flex-col gap-3.5 rounded-xl border-[1.5px] border-crayon bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply p-5 shadow-featured'
          >
            {/* Cal Header (lBwdT): Prev/Next círculos crayon + "Mes Año" Playfair. */}
            <div className='flex items-center justify-between'>
              <NavButton label={t('previousMonth')} onClick={() => goToMonth(-1)}>
                <ChevronLeft aria-hidden='true' className='relative h-4 w-4' />
              </NavButton>
              <h3 id={monthTitleId} className='font-heading text-[19px] font-bold text-text-primary'>
                {formatMonthTitle(viewMonth.year, viewMonth.month, locale)}
              </h3>
              <NavButton label={t('nextMonth')} onClick={() => goToMonth(1)}>
                <ChevronRight aria-hidden='true' className='relative h-4 w-4' />
              </NavButton>
            </div>

            {/* Weekday Row (Z9BEHO): S M T W T F S, Geist 11 muted. */}
            <div role='presentation' className='flex gap-0.5'>
              {WEEKDAYS.map((label, index) => (
                <span
                  key={index}
                  aria-hidden='true'
                  className='flex h-6 flex-1 items-center justify-center font-caption text-[11px] font-semibold tracking-[0.5px] text-text-muted'
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Cal Grid (C9NR7t): filas de semana, celdas de día 38. today=accent,
                selected=círculo crayon accent + text-inverse, blanks no-focusables. */}
            <div role='grid' aria-labelledby={monthTitleId} className='flex flex-col gap-0.5'>
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} role='row' className='flex gap-0.5'>
                  {week.map((day, dayIndex) => {
                    if (day === null) {
                      return <span key={dayIndex} role='gridcell' aria-hidden='true' className='h-[38px] flex-1' />
                    }
                    const cell: DayParts = { year: viewMonth.year, month: viewMonth.month, day }
                    const isSelected = sameDay(cell, draftDay)
                    const isToday = sameDay(cell, today)
                    return (
                      <div key={dayIndex} role='gridcell' aria-selected={isSelected} className='flex h-[38px] flex-1 items-center justify-center'>
                        <button
                          type='button'
                          onClick={() => selectDay(day)}
                          aria-label={formatTriggerLabel(cell, locale)}
                          aria-pressed={isSelected}
                          className='relative flex h-9 w-9 items-center justify-center rounded-full'
                        >
                          {isSelected && <CrayonCircle />}
                          <span
                            className={`relative font-body text-sm ${
                              isSelected
                                ? 'font-bold text-text-inverse'
                                : isToday
                                  ? 'font-semibold text-accent-text'
                                  : 'text-text-primary'
                            }`}
                          >
                            {day}
                          </span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>

            {/* Cal Divider (KN1y8). */}
            <div aria-hidden='true' className='h-px w-full bg-border-subtle' />

            {/* TIME (extensión fuera del .pen): el componente Pencil es solo-día;
                este control compacto conserva la hora de la f41. Pill surface-input
                con borde crayon, coherente con el trigger. Default 09:00. */}
            <div className='flex items-center justify-between gap-3'>
              <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted'>{t('time')}</span>
              <div className='crayon-field relative flex h-9 items-center rounded-full bg-surface-input px-3.5'>
                <CrayonFieldOutline strokeWidth={1.2} />
                <input
                  type='time'
                  aria-label={t('timeLabel')}
                  value={draftTime}
                  onChange={(event) => setDraftTime(event.target.value)}
                  className='relative w-[78px] bg-transparent font-body text-sm text-text-primary outline-none'
                />
              </div>
            </div>

            {/* Cal Footer (FgsvR): "Today" + "Publish now" (clear, a la izquierda)
                y "Set date" (píldora accent crayon) a la derecha. */}
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-1'>
                <button
                  type='button'
                  onClick={goToday}
                  className='flex items-center gap-1.5 rounded-md px-1 py-2 font-caption text-[13px] font-medium text-text-secondary'
                >
                  <Sun aria-hidden='true' className='h-3.5 w-3.5 text-accent-primary' />
                  {t('today')}
                </button>
                <button
                  type='button'
                  onClick={publishNow}
                  className='rounded-md px-1 py-2 font-caption text-[13px] font-medium text-text-muted'
                >
                  {t('publishNow')}
                </button>
              </div>
              <button
                type='button'
                onClick={confirm}
                className='relative rounded-full border border-text-primary bg-accent-primary px-5 py-2 font-body text-sm font-semibold text-text-inverse shadow-crayon'
              >
                {t('setDate')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Campo real del form: NO renombrar. resolvePublishAt lo lee por name. */}
      <input type='hidden' name='publishAt' value={value} />

      <span className='font-caption text-xs text-text-muted'>
        {value === '' ? t('publishesNow') : t('scheduledForLater')}
      </span>
    </div>
  )
}

// "Hoy" como DayParts (local). Aislado para reutilizar en el render y el estado
// inicial sin recalcular Date en varios sitios.
function toToday (): DayParts {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() }
}
