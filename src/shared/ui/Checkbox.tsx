import type { InputHTMLAttributes, ReactNode } from 'react'

import styles from './Checkbox.module.css'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
}

export function Checkbox({ className, label, ...props }: CheckboxProps) {
  return (
    <label className={[styles.label, className ?? ''].filter(Boolean).join(' ')}>
      <input className={styles.input} type="checkbox" {...props} />
      {label}
    </label>
  )
}
