import { type CSSProperties, type PointerEvent, type PropsWithChildren, useEffect, useId, useRef, useState } from 'react'

import styles from './BottomSheetModal.module.css'

interface BottomSheetModalProps extends PropsWithChildren {
  closeLabel?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
}

const CLOSE_DRAG_DISTANCE = 96

export function BottomSheetModal({
  children,
  closeLabel = 'Close',
  open,
  onOpenChange,
  title,
}: BottomSheetModalProps) {
  const titleId = useId()
  const dragStartY = useRef<number | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (!open) {
      return undefined
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onOpenChange(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onOpenChange, open])

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) {
    return null
  }

  function close() {
    setDragOffset(0)
    setIsDragging(false)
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
    <div className={styles.root}>
      <button aria-label={closeLabel} className={styles.backdrop} type="button" onClick={close} />
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className={[styles.sheet, isDragging ? styles.sheetDragging : ''].filter(Boolean).join(' ')}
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
