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
  | 'check'
  | 'chevron-down'
  | 'close'
  | 'plus'
  | 'question'
  | 'drag'
export type IconSize = 'sm' | 'md' | 'lg'
export type IconTone = 'inherit' | 'primary' | 'muted' | 'accent' | 'success' | 'danger' | 'inflow' | 'outflow'

interface IconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'color'> {
  name: IconName
  size?: IconSize
  tone?: IconTone
}

const iconClassNames: Record<IconName, string> = {
  archive: styles.archive,
  'arrow-in': styles.arrowIn,
  'arrow-out': styles.arrowOut,
  check: styles.check,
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

const toneClassNames: Record<IconTone, string> = {
  accent: styles.toneAccent,
  danger: styles.toneDanger,
  inflow: styles.toneInflow,
  inherit: '',
  muted: styles.toneMuted,
  outflow: styles.toneOutflow,
  primary: styles.tonePrimary,
  success: styles.toneSuccess,
}

export function Icon({
  'aria-hidden': ariaHidden = true,
  className,
  name,
  size = 'md',
  tone = 'inherit',
  ...props
}: IconProps) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={[styles.icon, iconClassNames[name], sizeClassNames[size], toneClassNames[tone], className ?? '']
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  )
}
