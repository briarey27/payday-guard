import { type InputHTMLAttributes, type ReactNode, type Ref, useId } from 'react'

import { Typography } from './Typography'
import styles from './Field.module.css'

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: ReactNode
  hint?: ReactNode
  inputClassName?: string
  label?: ReactNode
  ref?: Ref<HTMLInputElement>
  variant?: 'default' | 'amount'
}
export function TextInput({
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  className,
  error,
  hint,
  id,
  inputClassName,
  label,
  ref,
  variant = 'default',
  ...props
}: TextInputProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined
  const input = (
    <input
      aria-describedby={describedBy}
      aria-invalid={ariaInvalid ?? (error ? true : undefined)}
      className={[styles.control, variant === 'amount' ? styles.amount : '', inputClassName ?? ''].filter(Boolean).join(' ')}
      id={controlId}
      ref={ref}
      {...props}
    />
  )

  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      {label ? <Typography as="label" className={styles.label} htmlFor={controlId} size="body" weight="semibold">{label}{input}</Typography> : input}
      {hint ? <Typography as="small" className={styles.hint} id={hintId} size="caption" tone="muted">{hint}</Typography> : null}
      {error ? <Typography as="small" className={styles.error} id={errorId} role="alert" size="caption" tone="danger">{error}</Typography> : null}
    </div>
  )
}
