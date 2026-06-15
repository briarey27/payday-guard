import type { ReactNode, SelectHTMLAttributes } from 'react'

import styles from './Select.module.css'

interface SelectOption {
  disabled?: boolean
  label: ReactNode
  value: string
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: ReactNode
  hint?: ReactNode
  label?: ReactNode
  options: SelectOption[]
  selectClassName?: string
}

export function Select({
  className,
  error,
  hint,
  label,
  options,
  selectClassName,
  ...props
}: SelectProps) {
  const select = (
    <select className={[styles.select, selectClassName ?? ''].filter(Boolean).join(' ')} {...props}>
      {options.map((option) => (
        <option disabled={option.disabled} key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )

  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      {label ? <label className={styles.label}>{label}{select}</label> : select}
      {hint ? <p className={styles.hint}>{hint}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  )
}
