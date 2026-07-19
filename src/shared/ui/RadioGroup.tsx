import type { FieldsetHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

import { Typography } from './Typography'
import styles from './Field.module.css'

export interface RadioGroupProps extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  error?: ReactNode
  hint?: ReactNode
  legend: ReactNode
}

export function RadioGroup({ children, className, error, hint, legend, ...props }: RadioGroupProps) {
  return (
    <fieldset className={[styles.fieldset, className ?? ''].filter(Boolean).join(' ')} {...props}>
      <Typography as="legend" className={styles.legend} size="body" weight="semibold">{legend}</Typography>
      <div className={styles.options}>{children}</div>
      {hint ? <Typography as="small" size="caption" tone="muted">{hint}</Typography> : null}
      {error ? <Typography as="small" role="alert" size="caption" tone="danger">{error}</Typography> : null}
    </fieldset>
  )
}

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
}

export function Radio({ className, label, ...props }: RadioProps) {
  return (
    <Typography as="label" className={[styles.choiceLabel, className ?? ''].filter(Boolean).join(' ')} size="body">
      <input className={styles.choice} type="radio" {...props} />
      {label}
    </Typography>
  )
}
