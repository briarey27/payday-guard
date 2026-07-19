import type { PropsWithChildren } from 'react'

import styles from './Screen.module.css'

interface ScreenProps extends PropsWithChildren {
  contentClassName?: string
}

export function Screen({ children, contentClassName }: ScreenProps) {
  return (
    <section className={styles.screen}>
      <div className={[styles.content, contentClassName].filter(Boolean).join(' ')}>{children}</div>
    </section>
  )
}
