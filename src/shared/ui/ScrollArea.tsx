import type { HTMLAttributes } from 'react'

import styles from './ScrollArea.module.css'

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  axis?: 'x' | 'y' | 'both'
}

export function ScrollArea({ axis = 'y', className, tabIndex = 0, ...props }: ScrollAreaProps) {
  return <div className={[styles.root, styles[axis], className ?? ''].filter(Boolean).join(' ')} tabIndex={tabIndex} {...props} />
}
