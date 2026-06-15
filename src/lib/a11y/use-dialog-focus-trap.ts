'use client'

import { useEffect, useRef, type RefObject } from 'react'

// Focus trap accesible para diálogos modales (A-004 / AA-005), sin
// dependencias nuevas. Al abrir: guarda el elemento que tenía el foco, mueve el
// foco al primer focusable del diálogo y atrapa Tab/Shift+Tab dentro de él.
// Escape cierra (vía onClose). Al cerrar (o desmontar): devuelve el foco al
// disparador. Pensado para diálogos cuyo contenido se monta/desmonta con `open`.

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function focusableElements (container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE))
}

export interface UseDialogFocusTrapOptions {
  open: boolean
  onClose: () => void
}

export function useDialogFocusTrap<T extends HTMLElement> (
  { open, onClose }: UseDialogFocusTrapOptions
): RefObject<T | null> {
  const dialogRef = useRef<T>(null)
  // onClose puede cambiar de identidad entre renders; lo leemos por ref para no
  // re-suscribir el listener (y no re-disparar el efecto) en cada render. La
  // asignación va en un efecto (no en render) para no mutar la ref durante el
  // render.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    if (dialog === null) return

    const trigger = document.activeElement as HTMLElement | null

    // Foco inicial dentro del diálogo (primer focusable, o el propio diálogo).
    const initial = focusableElements(dialog)
    if (initial.length > 0) {
      initial[0].focus()
    } else {
      dialog.tabIndex = -1
      dialog.focus()
    }

    function handleKeyDown (event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = focusableElements(dialog as HTMLElement)
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (event.shiftKey) {
        if (active === first || !(dialog as HTMLElement).contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !(dialog as HTMLElement).contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      // Devuelve el foco al disparador si sigue en el documento.
      if (trigger !== null && document.contains(trigger)) {
        trigger.focus()
      }
    }
  }, [open])

  return dialogRef
}
