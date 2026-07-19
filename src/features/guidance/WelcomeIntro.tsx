import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@/shared/ui/Button'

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

    return () => {
      window.clearTimeout(focusTimer)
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
          <span className={styles.mark}>PG</span>
        </div>
        <div className={styles.copy}>
          <p className={styles.kicker}>Payday Guard</p>
          <h1 id={titleId}>{title}</h1>
          <p>{body}</p>
        </div>
        <Button
          ref={startButtonRef}
          className={styles.startButton}
          fullWidth
          onClick={onStart}
        >
          {startLabel}
        </Button>
      </div>
    </section>,
    document.body,
  )
}
