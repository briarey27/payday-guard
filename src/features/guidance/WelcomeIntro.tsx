import { useEffect } from 'react'
import { createPortal } from 'react-dom'

import styles from './WelcomeIntro.module.css'

interface WelcomeIntroProps {
  body: string
  title: string
  onComplete: () => void
}

export function WelcomeIntro({ body, title, onComplete }: WelcomeIntroProps) {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeout = window.setTimeout(onComplete, reducedMotion ? 350 : 1800)

    return () => window.clearTimeout(timeout)
  }, [onComplete])

  useEffect(() => {
    const appRoot = document.getElementById('root')
    const wasAppRootInert = appRoot?.inert ?? false

    if (appRoot) {
      appRoot.inert = true
    }

    return () => {
      if (appRoot) {
        appRoot.inert = wasAppRootInert
      }
    }
  }, [])

  return createPortal(
    <section aria-live="polite" className={styles.root} role="status">
      <div aria-hidden="true" className={styles.halo} />
      <div className={styles.stage}>
        <div aria-hidden="true" className={styles.markWrap}>
          <span className={styles.orbit} />
          <span className={styles.orbitMarker} />
          <span className={styles.mark}>PG</span>
        </div>
        <div className={styles.copy}>
          <p className={styles.kicker}>Payday Guard</p>
          <h1>{title}</h1>
          <p>{body}</p>
        </div>
      </div>
    </section>,
    document.body,
  )
}
