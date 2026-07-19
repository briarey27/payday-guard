import type { InputHTMLAttributes, ReactNode } from 'react'

import { Typography } from './Typography'
import styles from './Field.module.css'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
}
export function Checkbox({ className, label, ...props }: CheckboxProps) {
  return (
    <Typography as="label" className={[styles.choiceLabel, className ?? ''].filter(Boolean).join(' ')} size="body">
      <input className={styles.choice} type="checkbox" {...props} />
      {label}
    </Typography>
  )
}
