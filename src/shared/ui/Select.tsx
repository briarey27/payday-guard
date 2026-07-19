import { type ReactNode, type SelectHTMLAttributes, useId } from 'react'

import { Typography } from './Typography'
import styles from './Field.module.css'

export interface SelectOption {
  disabled?: boolean
  label: ReactNode
  value: string
}
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: ReactNode
  hint?: ReactNode
  label?: ReactNode
  options: SelectOption[]
  selectClassName?: string
}

export function Select({
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  className,
  error,
  hint,
  id,
  label,
  options,
  selectClassName,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined
  const select = (
    <select
      aria-describedby={describedBy}
      aria-invalid={ariaInvalid ?? (error ? true : undefined)}
      className={[styles.control, selectClassName ?? ''].filter(Boolean).join(' ')}
      id={controlId}
      {...props}
    >
      {options.map((option) => (
        <option disabled={option.disabled} key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )

  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      {label ? <Typography as="label" className={styles.label} htmlFor={controlId} size="body" weight="semibold">{label}{select}</Typography> : select}
      {hint ? <Typography as="small" className={styles.hint} id={hintId} size="caption" tone="muted">{hint}</Typography> : null}
      {error ? <Typography as="small" className={styles.error} id={errorId} role="alert" size="caption" tone="danger">{error}</Typography> : null}
    </div>
  )
}
