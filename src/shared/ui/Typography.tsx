import type { HTMLAttributes, PropsWithChildren } from 'react'

import styles from './Typography.module.css'

interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  muted?: boolean
}

export function Eyebrow({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={[styles.eyebrow, className ?? ''].filter(Boolean).join(' ')} {...props} />
}

export function Text({ className, muted = false, ...props }: PropsWithChildren<TextProps>) {
  return (
    <p
      className={[
        styles.text,
        muted ? styles.muted : '',
        className ?? '',
      ].filter(Boolean).join(' ')}
      {...props}
    />
  )
}
