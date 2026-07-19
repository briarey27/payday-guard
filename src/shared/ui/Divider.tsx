import type { HTMLAttributes } from 'react'

import styles from './Divider.module.css'

export interface DividerProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical'
}

export function Divider({ className, orientation = 'horizontal', ...props }: DividerProps) {
  return <hr aria-orientation={orientation} className={[styles.divider, styles[orientation], className ?? ''].filter(Boolean).join(' ')} {...props} />
}
