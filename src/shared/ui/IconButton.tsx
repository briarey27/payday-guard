import type { ComponentProps } from 'react'

import { Button } from '@/shared/ui/Button'
import { Icon, type IconName, type IconSize } from '@/shared/ui/Icon'

import styles from './IconButton.module.css'

type ButtonProps = ComponentProps<typeof Button>
type IconButtonSize = 'sm' | 'md' | 'lg'

interface IconButtonProps extends Omit<ButtonProps, 'aria-label' | 'children' | 'iconOnly' | 'size'> {
  iconSize?: IconSize
  label: string
  name: IconName
  size?: IconButtonSize
}

const sizeClassNames: Record<IconButtonSize, string> = {
  lg: styles.sizeLg,
  md: styles.sizeMd,
  sm: styles.sizeSm,
}

export function IconButton({
  className,
  iconSize = 'md',
  label,
  name,
  size = 'md',
  variant = 'ghost',
  ...props
}: IconButtonProps) {
  return (
    <Button
      aria-label={label}
      className={[styles.button, sizeClassNames[size], className ?? ''].filter(Boolean).join(' ')}
      iconOnly
      size={size}
      variant={variant}
      {...props}
    >
      <Icon name={name} size={iconSize} />
    </Button>
  )
}
