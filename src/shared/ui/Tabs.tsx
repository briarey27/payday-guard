import { type KeyboardEvent, type ReactNode, useRef } from 'react'

import { Button } from './Button'
import styles from './Tabs.module.css'
import { Typography } from './Typography'

export interface TabItem {
  disabled?: boolean
  label: ReactNode
  value: string
}
export interface TabsProps {
  ariaLabel: string
  items: TabItem[]
  onValueChange: (value: string) => void
  value: string
}

export function Tabs({ ariaLabel, items, onValueChange, value }: TabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = items.findIndex((item) => item.value === value && !item.disabled)
  const tabStopIndex = selectedIndex >= 0
    ? selectedIndex
    : items.findIndex((item) => !item.disabled)

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return
    }

    const enabledIndexes = items
      .map((item, index) => (item.disabled ? -1 : index))
      .filter((index) => index >= 0)

    if (enabledIndexes.length === 0) {
      return
    }

    event.preventDefault()
    const currentPosition = enabledIndexes.indexOf(currentIndex)
    let nextPosition = currentPosition

    if (event.key === 'Home') nextPosition = 0
    if (event.key === 'End') nextPosition = enabledIndexes.length - 1
    if (event.key === 'ArrowRight') nextPosition = (currentPosition + 1) % enabledIndexes.length
    if (event.key === 'ArrowLeft') nextPosition = (currentPosition - 1 + enabledIndexes.length) % enabledIndexes.length

    const nextIndex = enabledIndexes[nextPosition]
    const nextItem = nextIndex === undefined ? undefined : items[nextIndex]
    if (nextIndex === undefined || !nextItem) return

    onValueChange(nextItem.value)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <div aria-label={ariaLabel} aria-orientation="horizontal" className={styles.tabs} role="tablist">
      {items.map((item, index) => {
        const isActive = item.value === value

        return (
          <Button
            aria-selected={isActive}
            className={[styles.tab, isActive ? styles.active : ''].filter(Boolean).join(' ')}
            disabled={item.disabled}
            key={item.value}
            ref={(node) => {
              tabRefs.current[index] = node
            }}
            role="tab"
            size="md"
            tabIndex={index === tabStopIndex ? 0 : -1}
            variant={isActive ? 'primary' : 'secondary'}
            onClick={() => onValueChange(item.value)}
            onKeyDown={(event) => moveFocus(event, index)}
          >
            <Typography
              align="center"
              as="span"
              className={styles.label}
              size="label"
              truncate
              weight="bold"
            >
              {item.label}
            </Typography>
          </Button>
        )
      })}
    </div>
  )
}
