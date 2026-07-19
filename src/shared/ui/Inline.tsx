import type { HTMLAttributes } from 'react'

import type { LayoutAlign, LayoutGap } from './Stack'
import styles from './Layout.module.css'

export type InlineJustify = 'start' | 'center' | 'end' | 'between'

export interface InlineProps extends HTMLAttributes<HTMLDivElement> {
  align?: LayoutAlign
  gap?: LayoutGap
  justify?: InlineJustify
  wrap?: boolean
}

export function Inline({ align = 'center', className, gap = 'md', justify = 'start', wrap = false, ...props }: InlineProps) {
  return <div className={[styles.inline, styles[`gap-${gap}`], styles[`align-${align}`], styles[`justify-${justify}`], wrap ? styles.wrap : '', className ?? ''].filter(Boolean).join(' ')} {...props} />
}
