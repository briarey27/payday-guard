import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'

import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent' | 'inflow' | 'outflow' | 'unstyled'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  fullWidth?: boolean
  iconOnly?: boolean
  loading?: boolean
  loadingLabel?: ReactNode
  ref?: Ref<HTMLButtonElement>
  size?: ButtonSize
  variant?: ButtonVariant
}
export function Button({
  children,
  className,
  disabled,
  fullWidth = false,
  iconOnly = false,
  loading = false,
  loadingLabel,
  size = 'md',
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading

  return (
    <button
      aria-busy={loading || undefined}
      className={[
        styles.button,
        styles[variant],
        styles[size],
        fullWidth ? styles.fullWidth : '',
        iconOnly ? styles.iconOnly : '',
        loading ? styles.loading : '',
        className ?? '',
      ].filter(Boolean).join(' ')}
      disabled={isDisabled}
      type={type}
      {...props}
    >
      <span className={styles.content}>{loading && loadingLabel ? loadingLabel : children}</span>
      {loading ? <span aria-hidden="true" className={styles.spinner} /> : null}
    </button>
  )
}
