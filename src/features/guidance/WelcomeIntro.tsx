import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

import nuqoraMarkUrl from '@/assets/brand/nuqora-mark.svg'
import { Button } from '@/shared/ui/Button'
import { Typography } from '@/shared/ui/Typography'

import styles from './WelcomeIntro.module.css'

interface WelcomeIntroProps {
  body: string
  startLabel: string
  title: string
  onStart: () => void
}

export function WelcomeIntro({ body, startLabel, title, onStart }: WelcomeIntroProps) {
  const titleId = useId()
  const startButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const appRoot = document.getElementById('root')
    const wasAppRootInert = appRoot?.inert ?? false
    const previousOverflow = document.body.style.overflow

    if (appRoot) {
      appRoot.inert = true
    }
    document.body.style.overflow = 'hidden'

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const focusTimer = window.setTimeout(
      () => startButtonRef.current?.focus({ preventScroll: true }),
      reducedMotion ? 0 : 950,
    )
    const keepFocusInside = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.preventDefault()
        startButtonRef.current?.focus({ preventScroll: true })
      }
    }

    document.addEventListener('keydown', keepFocusInside)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', keepFocusInside)
      document.body.style.overflow = previousOverflow
      if (appRoot) {
        appRoot.inert = wasAppRootInert
      }
    }
  }, [])

  return createPortal(
    <section
      aria-labelledby={titleId}
      aria-modal="true"
      className={styles.root}
      role="dialog"
    >
      <div aria-hidden="true" className={styles.halo} />
      <div className={styles.stage}>
        <div aria-hidden="true" className={styles.markWrap}>
          <span className={styles.orbit} />
          <span className={styles.orbitMarker} />
          <img alt="" className={styles.mark} src={nuqoraMarkUrl} />
        </div>
        <div className={styles.copy}>
          <Typography caps size="caption" tone="inverse" weight="semibold" align="center">Nuqora money</Typography>
          <Typography as="h1" id={titleId} size="display" tone="inverse" weight="bold" align="center">{title}</Typography>
          <Typography className={styles.body} size="label" tone="inverse" align="center">{body}</Typography>
        </div>
        <Button
          ref={startButtonRef}
          className={styles.startButton}
          fullWidth
          size="lg"
          variant="accent"
          onClick={onStart}
        >
          <Typography as="span" weight="semibold">{startLabel}</Typography>
        </Button>
      </div>
    </section>,
    document.body,
  )
}
