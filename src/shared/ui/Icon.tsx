import type { HTMLAttributes } from 'react'

import styles from './Icon.module.css'

export type IconName =
  | 'settings'
  | 'history'
  | 'target'
  | 'arrow-in'
  | 'arrow-out'
  | 'edit'
  | 'archive'
  | 'delete'
  | 'undo'
  | 'chevron-down'
  | 'close'
  | 'plus'
  | 'question'
  | 'drag'
export type IconSize = 'sm' | 'md' | 'lg'

interface IconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  name: IconName
  size?: IconSize
}

const iconClassNames: Record<IconName, string> = {
  archive: styles.archive,
  'arrow-in': styles.arrowIn,
  'arrow-out': styles.arrowOut,
  'chevron-down': styles.chevronDown,
  close: styles.close,
  delete: styles.delete,
  drag: styles.drag,
  edit: styles.edit,
  history: styles.history,
  plus: styles.plus,
  question: styles.question,
  settings: styles.settings,
  target: styles.target,
  undo: styles.undo,
}

const sizeClassNames: Record<IconSize, string> = {
  lg: styles.sizeLg,
  md: styles.sizeMd,
  sm: styles.sizeSm,
}

export function Icon({
  'aria-hidden': ariaHidden = true,
  className,
  name,
  size = 'md',
  ...props
}: IconProps) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={[styles.icon, iconClassNames[name], sizeClassNames[size], className ?? '']
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  )
}
