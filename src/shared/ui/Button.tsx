import type { ButtonHTMLAttributes, Ref } from 'react'

import styles from './Button.module.css'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  fullWidth?: boolean
  ref?: Ref<HTMLButtonElement>
  variant?: ButtonVariant
}

function getButtonClassName(variant: ButtonVariant, fullWidth: boolean, className?: string) {
  return [
    styles.button,
    styles[variant],
    fullWidth ? styles.fullWidth : '',
    className ?? '',
  ].filter(Boolean).join(' ')
}

export function Button({
  className,
  fullWidth = false,
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={getButtonClassName(variant, fullWidth, className)}
      type={type}
      {...props}
    />
  )
}
