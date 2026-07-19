import { type InputHTMLAttributes, type ReactNode, type Ref, useId } from 'react'

import { Typography } from './Typography'
import styles from './Field.module.css'

export interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  error?: ReactNode
  hint?: ReactNode
  inputClassName?: string
  label: ReactNode
  ref?: Ref<HTMLInputElement>
}

export function FileInput({
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  className,
  error,
  hint,
  id,
  inputClassName,
  label,
  ref,
  ...props
}: FileInputProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      <Typography as="label" className={styles.label} htmlFor={controlId} size="body" weight="semibold">
        {label}
        <input
          ref={ref}
          aria-describedby={describedBy}
          aria-invalid={ariaInvalid ?? (error ? true : undefined)}
          className={[styles.control, styles.file, inputClassName ?? ''].filter(Boolean).join(' ')}
          id={controlId}
          type="file"
          {...props}
        />
      </Typography>
      {hint ? <Typography as="small" id={hintId} size="caption" tone="muted">{hint}</Typography> : null}
      {error ? <Typography as="small" id={errorId} role="alert" size="caption" tone="danger">{error}</Typography> : null}
    </div>
  )
}
