import { type CSSProperties, type PointerEvent, type PropsWithChildren, useEffect, useId, useRef, useState } from 'react'

import styles from './BottomSheetModal.module.css'

interface BottomSheetModalProps extends PropsWithChildren {
  backdropLabel?: string
  closeLabel?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
}

const CLOSE_DRAG_DISTANCE = 96
const SHEET_ANIMATION_MS = 240
type SheetState = 'opening' | 'open' | 'closing'

export function BottomSheetModal({
  backdropLabel = 'Close modal backdrop',
  children,
  closeLabel = 'Close',
  open,
  onOpenChange,
  title,
}: BottomSheetModalProps) {
  const titleId = useId()
  const dragStartY = useRef<number | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const previousOpenRef = useRef(open)
  const [isRendered, setIsRendered] = useState(open)
  const [sheetState, setSheetState] = useState<SheetState>(open ? 'opening' : 'closing')
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const wasOpen = previousOpenRef.current
    previousOpenRef.current = open

    if (open) {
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
    }, SHEET_ANIMATION_MS)

    return () => window.clearTimeout(timeout)
  }, [open])

  useEffect(() => {
    if (!isRendered) {
      return undefined
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onOpenChange(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isRendered, onOpenChange])

  useEffect(() => {
    if (!isRendered) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isRendered])

  if (!isRendered) {
    return null
  }

  const renderedSheetState = open ? sheetState : 'closing'

  function close() {
    setDragOffset(0)
    setIsDragging(false)
    setSheetState('closing')
    dragStartY.current = null
    onOpenChange(false)
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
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

  return (
    <div className={styles.root} data-state={renderedSheetState}>
      <button aria-label={backdropLabel} className={styles.backdrop} type="button" onClick={close} />
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className={[styles.sheet, isDragging ? styles.sheetDragging : ''].filter(Boolean).join(' ')}
        data-state={renderedSheetState}
        role="dialog"
        style={{ '--sheet-drag-offset': `${dragOffset}px` } as CSSProperties}
      >
        <header className={styles.header}>
          <button
            aria-label="Drag down to close"
            className={styles.dragHandle}
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <span aria-hidden="true" className={styles.handleBar} />
          </button>
          <div className={styles.titleRow}>
            <h3 className={styles.title} id={titleId}>{title}</h3>
            <button aria-label={closeLabel} className={styles.closeButton} type="button" onClick={close}>x</button>
          </div>
        </header>
        <div className={styles.content}>{children}</div>
      </section>
    </div>
  )
}
