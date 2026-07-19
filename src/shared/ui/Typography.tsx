import type { ComponentPropsWithoutRef, ElementType, HTMLAttributes, PropsWithChildren } from 'react'

import styles from './Typography.module.css'

export type TypographyElement = 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'strong' | 'small' | 'label' | 'legend' | 'dt' | 'dd' | 'summary' | 'em'
export type TypographySize = 'caption' | 'body' | 'label' | 'title' | 'display'
export type TypographyWeight = 'regular' | 'semibold' | 'bold'
export type TypographyTone = 'default' | 'muted' | 'success' | 'warning' | 'danger' | 'inverse' | 'accent'
export type TypographyAlign = 'start' | 'center' | 'end'

type TypographyOwnProps<T extends TypographyElement> = {
  align?: TypographyAlign
  as?: T
  caps?: boolean
  numeric?: boolean
  size?: TypographySize
  tone?: TypographyTone
  truncate?: boolean
  visuallyHidden?: boolean
  weight?: TypographyWeight
}
export type TypographyProps<T extends TypographyElement = 'p'> = TypographyOwnProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof TypographyOwnProps<T>>

export function Typography<T extends TypographyElement = 'p'>({
  align = 'start',
  as,
  caps = false,
  className,
  numeric = false,
  size = 'body',
  tone = 'default',
  truncate = false,
  visuallyHidden = false,
  weight = 'regular',
  ...props
}: TypographyProps<T>) {
  const Component = (as ?? 'p') as ElementType

  return (
    <Component
      className={[
        styles.root,
        styles[size],
        styles[weight],
        styles[tone],
        styles[`align-${align}`],
        caps ? styles.caps : '',
        numeric ? styles.numeric : '',
        truncate ? styles.truncate : '',
        visuallyHidden ? styles.visuallyHidden : '',
        className ?? '',
      ].filter(Boolean).join(' ')}
      {...props}
    />
  )
}

export function Eyebrow({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <Typography
      as="p"
      caps
      className={className}
      size="caption"
      tone="muted"
      weight="semibold"
      {...props}
    />
  )
}

interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  muted?: boolean
}

export function Text({ className, muted = false, ...props }: PropsWithChildren<TextProps>) {
  return <Typography as="p" className={className} tone={muted ? 'muted' : 'default'} {...props} />
}
