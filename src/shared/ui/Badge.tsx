import type { HTMLAttributes } from 'react'

import styles from './Badge.module.css'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'inflow' | 'outflow'
export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  dot?: boolean
  size?: BadgeSize
  tone?: BadgeTone
}

export function Badge({ children, className, dot = false, size = 'md', tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span className={[styles.badge, styles[size], styles[tone], className ?? ''].filter(Boolean).join(' ')} {...props}>
      {dot ? <span aria-hidden="true" className={styles.dot} /> : null}
      {children}
    </span>
  )
}
