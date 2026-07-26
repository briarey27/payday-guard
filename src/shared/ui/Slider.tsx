import {
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  useId,
} from 'react'

import { Typography } from './Typography'
import styles from './Slider.module.css'

export interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  endLabel?: ReactNode
  label: ReactNode
  startLabel?: ReactNode
  valueLabel?: ReactNode
}

export function Slider({
  className,
  endLabel,
  id,
  label,
  max = 100,
  min = 0,
  startLabel,
  style,
  value,
  valueLabel,
  ...props
}: SliderProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const numericMin = Number(min)
  const numericMax = Number(max)
  const numericValue = Number(value ?? numericMin)
  const range = numericMax - numericMin
  const progress = range > 0
    ? Math.min(100, Math.max(0, ((numericValue - numericMin) / range) * 100))
    : 0
  const sliderStyle = {
    ...style,
    '--slider-progress': `${progress}%`,
  } as CSSProperties

  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      <div className={styles.header}>
        <Typography as="label" htmlFor={controlId} size="body" weight="semibold">
          {label}
        </Typography>
        {valueLabel ? (
          <Typography as="span" numeric size="body" weight="bold">
            {valueLabel}
          </Typography>
        ) : null}
      </div>
      <input
        className={styles.slider}
        id={controlId}
        max={max}
        min={min}
        style={sliderStyle}
        type="range"
        value={value}
        {...props}
      />
      {startLabel || endLabel ? (
        <div className={styles.bounds}>
          <Typography as="span" numeric size="caption" tone="muted">
            {startLabel}
          </Typography>
          <Typography as="span" numeric size="caption" tone="muted">
            {endLabel}
          </Typography>
        </div>
      ) : null}
    </div>
  )
}
