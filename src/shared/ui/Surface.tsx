import type { ComponentPropsWithRef, ElementType } from 'react'

import styles from './Surface.module.css'

export type SurfaceElement = 'div' | 'section' | 'article' | 'aside' | 'form'
export type SurfaceTone = 'default' | 'soft' | 'accent' | 'success' | 'warning' | 'danger'
export type SurfacePadding = 'none' | 'sm' | 'md' | 'lg'
export type SurfaceRadius = 'none' | 'sm' | 'md' | 'lg'
export type SurfaceElevation = 'none' | 'card' | 'elevated'

type SurfaceOwnProps<T extends SurfaceElement> = {
  as?: T
  elevation?: SurfaceElevation
  padding?: SurfacePadding
  radius?: SurfaceRadius
  ref?: ComponentPropsWithRef<T>['ref']
  tone?: SurfaceTone
}

export type SurfaceProps<T extends SurfaceElement = 'div'> = SurfaceOwnProps<T> &
  Omit<ComponentPropsWithRef<T>, keyof SurfaceOwnProps<T>>

export function Surface<T extends SurfaceElement = 'div'>({
  as,
  className,
  elevation = 'none',
  padding = 'md',
  radius = 'lg',
  ref,
  tone = 'default',
  ...props
}: SurfaceProps<T>) {
  const Component = (as ?? 'div') as ElementType

  return (
    <Component
      ref={ref}
      className={[
        styles.surface,
        styles[tone],
        styles[`padding-${padding}`],
        styles[`radius-${radius}`],
        styles[`elevation-${elevation}`],
        className ?? '',
      ].filter(Boolean).join(' ')}
      {...props}
    />
  )
}

export type CardProps = Omit<SurfaceProps<'article'>, 'as'>

export function Card({ elevation = 'elevated', ...props }: CardProps) {
  return <Surface as="article" elevation={elevation} {...props} />
}
