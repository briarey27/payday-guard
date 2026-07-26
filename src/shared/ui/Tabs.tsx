import { type CSSProperties, type KeyboardEvent, type ReactNode, useRef } from 'react'

import { Button } from './Button'
import styles from './Tabs.module.css'
import { Typography } from './Typography'

export interface TabItem {
  disabled?: boolean
  label: ReactNode
  value: string
}
export interface TabsProps {
  animateVisualPosition?: boolean
  ariaLabel: string
  items: TabItem[]
  onValueChange: (value: string) => void
  value: string
  visualPosition?: number | string
}

export function Tabs({
  animateVisualPosition = true,
  ariaLabel,
  items,
  onValueChange,
  value,
  visualPosition,
}: TabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = items.findIndex((item) => item.value === value && !item.disabled)
  const tabStopIndex = selectedIndex >= 0
    ? selectedIndex
    : items.findIndex((item) => !item.disabled)
  const indicatorPosition = visualPosition ?? Math.max(0, selectedIndex)
  const tabsStyle = {
    '--tabs-count': Math.max(1, items.length),
    '--tabs-indicator-position': indicatorPosition,
  } as CSSProperties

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
    <div
      aria-label={ariaLabel}
      aria-orientation="horizontal"
      className={[
        styles.tabs,
        animateVisualPosition ? '' : styles.directPosition,
      ].filter(Boolean).join(' ')}
      role="tablist"
      style={tabsStyle}
    >
      <span aria-hidden="true" className={styles.indicator} />
      {items.map((item, index) => (
        <Button
          aria-selected={item.value === value}
          className={styles.tab}
          disabled={item.disabled}
          key={item.value}
          ref={(node) => {
            tabRefs.current[index] = node
          }}
          role="tab"
          size="md"
          tabIndex={index === tabStopIndex ? 0 : -1}
          variant="unstyled"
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
      ))}
      <div aria-hidden="true" className={styles.activeLabels}>
        {items.map((item) => (
          <span className={styles.activeLabelCell} key={item.value}>
            <Typography
              align="center"
              as="span"
              className={styles.activeLabel}
              size="label"
              truncate
              weight="bold"
            >
              {item.label}
            </Typography>
          </span>
        ))}
      </div>
    </div>
  )
}
