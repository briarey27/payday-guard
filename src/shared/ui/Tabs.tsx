import type { ReactNode } from 'react'

import styles from './Tabs.module.css'

interface TabItem {
  disabled?: boolean
  label: ReactNode
  value: string
}

interface TabsProps {
  ariaLabel: string
  className?: string
  items: TabItem[]
  onValueChange: (value: string) => void
  value: string
}

export function Tabs({ ariaLabel, className, items, onValueChange, value }: TabsProps) {
  return (
    <div aria-label={ariaLabel} className={[styles.tabs, className ?? ''].filter(Boolean).join(' ')} role="tablist">
      {items.map((item) => {
        const isActive = item.value === value

        return (
          <button
            aria-selected={isActive}
            className={[styles.tab, isActive ? styles.active : ''].filter(Boolean).join(' ')}
            disabled={item.disabled}
            key={item.value}
            role="tab"
            type="button"
            onClick={() => onValueChange(item.value)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
