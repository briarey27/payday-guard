import type { InputHTMLAttributes, ReactNode } from 'react'

import styles from './TextInput.module.css'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: ReactNode
  hint?: ReactNode
  inputClassName?: string
  label?: ReactNode
}

export function TextInput({
  className,
  error,
  hint,
  inputClassName,
  label,
  ...props
}: TextInputProps) {
  const input = <input className={[styles.input, inputClassName ?? ''].filter(Boolean).join(' ')} {...props} />

  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      {label ? <label className={styles.label}>{label}{input}</label> : input}
      {hint ? <p className={styles.hint}>{hint}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  )
}
