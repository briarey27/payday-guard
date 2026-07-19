import type { HTMLAttributes } from 'react'

import styles from './Layout.module.css'

export type LayoutGap = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type LayoutAlign = 'start' | 'center' | 'end' | 'stretch'

export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  align?: LayoutAlign
  gap?: LayoutGap
}

export function Stack({ align = 'stretch', className, gap = 'md', ...props }: StackProps) {
  return <div className={[styles.stack, styles[`gap-${gap}`], styles[`align-${align}`], className ?? ''].filter(Boolean).join(' ')} {...props} />
}
