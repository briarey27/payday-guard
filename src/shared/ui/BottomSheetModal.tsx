import { type CSSProperties, type PointerEvent, type PropsWithChildren, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import styles from './BottomSheetModal.module.css'

interface BottomSheetModalProps extends PropsWithChildren {
  backdropLabel?: string
  closeLabel?: string
  dismissible?: boolean
  open: boolean
  onAfterClose?: () => void
  onOpenChange: (open: boolean) => void
  title: string
}

const CLOSE_DRAG_DISTANCE = 96
const SHEET_ANIMATION_MS = 240
const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not(:disabled):not([tabindex="-1"])',
  'input:not(:disabled):not([tabindex="-1"])',
  'select:not(:disabled):not([tabindex="-1"])',
  'textarea:not(:disabled):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')
type SheetState = 'opening' | 'open' | 'closing'

export function BottomSheetModal({
  backdropLabel = 'Close modal backdrop',
  children,
  closeLabel = 'Close',
  dismissible = true,
  open,
  onAfterClose,
  onOpenChange,
  title,
}: BottomSheetModalProps) {
  const titleId = useId()
  const dragStartY = useRef<number | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const previousFocusedElementRef = useRef<HTMLElement | null>(null)
  const previousOpenRef = useRef(false)
  const sheetRef = useRef<HTMLElement>(null)
  const [isRendered, setIsRendered] = useState(open)
  const [sheetState, setSheetState] = useState<SheetState>(open ? 'opening' : 'closing')
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const wasOpen = previousOpenRef.current
    previousOpenRef.current = open

    if (open) {
      if (!wasOpen && document.activeElement instanceof HTMLElement) {
        previousFocusedElementRef.current = document.activeElement
      }

      const startTimer = window.setTimeout(() => {
        setIsRendered(true)
        setSheetState('opening')

        const frame = requestAnimationFrame(() => {
          setSheetState('open')
        })

        animationFrameRef.current = frame
      }, 0)

      return () => {
        window.clearTimeout(startTimer)
        if (animationFrameRef.current !== null) {
          cancelAnimationFrame(animationFrameRef.current)
          animationFrameRef.current = null
        }
      }
    }

    if (!wasOpen) {
      return undefined
    }

    const timeout = window.setTimeout(() => {
      setIsRendered(false)
      setDragOffset(0)
      setIsDragging(false)
      dragStartY.current = null
      onAfterClose?.()
    }, SHEET_ANIMATION_MS)

    return () => window.clearTimeout(timeout)
  }, [onAfterClose, open])

  useEffect(() => {
    if (!isRendered) {
      if (!open) {
        previousFocusedElementRef.current?.focus({ preventScroll: true })
        previousFocusedElementRef.current = null
      }

      return undefined
    }

    const sheet = sheetRef.current
    sheet?.focus({ preventScroll: true })

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && dismissible) {
        event.preventDefault()
        onOpenChange(false)
        return
      }

      if (event.key !== 'Tab' || !sheet) {
        return
      }

      const focusableElements = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]

      if (focusableElements.length === 0) {
        event.preventDefault()
        sheet.focus({ preventScroll: true })
        return
      }

      const firstFocusable = focusableElements[0]
      const lastFocusable = focusableElements.at(-1)
      const activeElement = document.activeElement

      if (!sheet.contains(activeElement)) {
        event.preventDefault()
        firstFocusable?.focus({ preventScroll: true })
      } else if (event.shiftKey && (activeElement === sheet || activeElement === firstFocusable)) {
        event.preventDefault()
        lastFocusable?.focus({ preventScroll: true })
      } else if (!event.shiftKey && activeElement === lastFocusable) {
        event.preventDefault()
        firstFocusable?.focus({ preventScroll: true })
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [dismissible, isRendered, onOpenChange, open])

  useEffect(() => {
    if (!isRendered) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    const appRoot = document.getElementById('root')
    const wasAppRootInert = appRoot?.inert ?? false
    document.body.style.overflow = 'hidden'
    if (appRoot) {
      appRoot.inert = true
    }

    return () => {
      document.body.style.overflow = previousOverflow
      if (appRoot) {
        appRoot.inert = wasAppRootInert
      }
    }
  }, [isRendered])

  if (!isRendered) {
    return null
  }

  const renderedSheetState = open ? sheetState : 'closing'

  function close() {
    if (!dismissible) {
      return
    }

    setDragOffset(0)
    setIsDragging(false)
    setSheetState('closing')
    dragStartY.current = null
    onOpenChange(false)
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!dismissible) {
      return
    }

    dragStartY.current = event.clientY
    setIsDragging(true)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (dragStartY.current === null) {
      return
    }

    setDragOffset(Math.max(0, event.clientY - dragStartY.current))
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.releasePointerCapture?.(event.pointerId)

    if (dragOffset >= CLOSE_DRAG_DISTANCE) {
      close()
      return
    }

    dragStartY.current = null
    setDragOffset(0)
    setIsDragging(false)
  }

  return createPortal(
    <div className={styles.root} data-state={renderedSheetState}>
      {dismissible ? (
        <button aria-label={backdropLabel} className={styles.backdrop} type="button" onClick={close} />
      ) : (
        <div aria-hidden="true" className={styles.backdrop} />
      )}
      <section
        ref={sheetRef}
        aria-labelledby={titleId}
        aria-modal="true"
        className={[styles.sheet, isDragging ? styles.sheetDragging : ''].filter(Boolean).join(' ')}
        data-state={renderedSheetState}
        role="dialog"
        style={{ '--sheet-drag-offset': `${dragOffset}px` } as CSSProperties}
        tabIndex={-1}
      >
        <header className={styles.header}>
          {dismissible ? (
            <button
              aria-label="Drag down to close"
              className={styles.dragHandle}
              tabIndex={-1}
              type="button"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <span aria-hidden="true" className={styles.handleBar} />
            </button>
          ) : null}
          <div className={styles.titleRow}>
            <h3 className={styles.title} id={titleId}>{title}</h3>
            {dismissible ? (
              <button aria-label={closeLabel} className={styles.closeButton} type="button" onClick={close}>×</button>
            ) : null}
          </div>
        </header>
        <div className={styles.content}>{children}</div>
      </section>
    </div>,
    document.body,
  )
}
