import { type CSSProperties, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  calculateCoachmarkLayout,
  type CoachmarkLayout,
  toBoxRect,
  type BoxRect,
} from '@/features/guidance/guidance-placement'
import { Button } from '@/shared/ui/Button'
import { Surface } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from './GuidanceOverlay.module.css'

interface GuidanceOverlayProps {
  body: string
  closeLabel: string
  hintLabel: string
  target: Element
  title: string
  onClose: () => void
}

interface OverlayMeasurement {
  layout: CoachmarkLayout
  spotlight: BoxRect
}

const SPOTLIGHT_PADDING = 8

function paddedSpotlight(rect: BoxRect): BoxRect {
  const left = Math.max(0, rect.left - SPOTLIGHT_PADDING)
  const top = Math.max(0, rect.top - SPOTLIGHT_PADDING)
  const right = Math.min(window.innerWidth, rect.right + SPOTLIGHT_PADDING)
  const bottom = Math.min(window.innerHeight, rect.bottom + SPOTLIGHT_PADDING)

  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  }
}

export function GuidanceOverlay({
  body,
  closeLabel,
  hintLabel,
  target,
  title,
  onClose,
}: GuidanceOverlayProps) {
  const titleId = useId()
  const bubbleRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [measurement, setMeasurement] = useState<OverlayMeasurement | null>(null)

  useLayoutEffect(() => {
    let animationFrame: number | null = null

    function measure() {
      animationFrame = null
      const bubble = bubbleRef.current

      if (!bubble || !target.isConnected) {
        return
      }

      const targetRect = toBoxRect(target.getBoundingClientRect())
      const bubbleRect = toBoxRect(bubble.getBoundingClientRect())
      const viewport = {
        height: window.innerHeight,
        left: 0,
        top: 0,
        width: window.innerWidth,
      }

      setMeasurement({
        layout: calculateCoachmarkLayout(targetRect, bubbleRect, viewport),
        spotlight: paddedSpotlight(targetRect),
      })
    }

    function scheduleMeasure() {
      if (animationFrame === null) {
        animationFrame = requestAnimationFrame(measure)
      }
    }

    measure()
    const resizeObserver = new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(target)
    if (bubbleRef.current) {
      resizeObserver.observe(bubbleRef.current)
    }
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, { capture: true, passive: true })
    window.visualViewport?.addEventListener('resize', scheduleMeasure)
    window.visualViewport?.addEventListener('scroll', scheduleMeasure)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('scroll', scheduleMeasure, true)
      window.visualViewport?.removeEventListener('resize', scheduleMeasure)
      window.visualViewport?.removeEventListener('scroll', scheduleMeasure)
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame)
      }
    }
  }, [target])

  useEffect(() => {
    const previousFocusedElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    const appRoot = document.getElementById('root')
    const wasAppRootInert = appRoot?.inert ?? false
    const previousOverflow = document.body.style.overflow
    const focusFrame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true })
    })

    document.body.style.overflow = 'hidden'
    if (appRoot) {
      appRoot.inert = true
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'Tab') {
        event.preventDefault()
        closeButtonRef.current?.focus({ preventScroll: true })
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      cancelAnimationFrame(focusFrame)
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (appRoot) {
        appRoot.inert = wasAppRootInert
      }
      requestAnimationFrame(() => previousFocusedElement?.focus({ preventScroll: true }))
    }
  }, [onClose])

  const spotlight = measurement?.spotlight
  const layout = measurement?.layout
  const cardStyle = {
    '--coachmark-arrow-offset': `${layout?.arrowOffset ?? 0}px`,
    left: `${layout?.left ?? 0}px`,
    top: `${layout?.top ?? 0}px`,
  } as CSSProperties

  return createPortal(
    <div className={styles.root} data-ready={measurement ? 'true' : 'false'}>
      <div aria-hidden="true" className={styles.blocker} />
      {spotlight ? (
        <>
          <div aria-hidden="true" className={styles.shade} style={{ height: spotlight.top, inset: '0 0 auto' }} />
          <div aria-hidden="true" className={styles.shade} style={{ inset: `${spotlight.bottom}px 0 0` }} />
          <div aria-hidden="true" className={styles.shade} style={{ height: spotlight.height, left: 0, top: spotlight.top, width: spotlight.left }} />
          <div aria-hidden="true" className={styles.shade} style={{ height: spotlight.height, left: spotlight.right, right: 0, top: spotlight.top }} />
          <div
            aria-hidden="true"
            className={styles.spotlight}
            style={{
              height: spotlight.height,
              left: spotlight.left,
              top: spotlight.top,
              width: spotlight.width,
            }}
          />
        </>
      ) : null}
      <Surface
        ref={bubbleRef}
        aria-labelledby={titleId}
        aria-modal="true"
        className={styles.card}
        data-placement={layout?.placement ?? 'bottom'}
        elevation="elevated"
        role="dialog"
        style={cardStyle}
        tone="soft"
      >
        <span aria-hidden="true" className={styles.arrow} />
        <Typography caps size="caption" tone="muted" weight="semibold">{hintLabel}</Typography>
        <Typography as="h2" id={titleId} size="title" weight="bold">{title}</Typography>
        <Typography tone="muted">{body}</Typography>
        <Button ref={closeButtonRef} fullWidth type="button" onClick={onClose}>
          <Typography as="span" tone="inverse" weight="semibold">{closeLabel}</Typography>
        </Button>
      </Surface>
    </div>,
    document.body,
  )
}
