import type { HTMLAttributes, ReactNode } from 'react'

import { Stack } from './Stack'
import { Surface } from './Surface'
import { Typography } from './Typography'
import styles from './Notice.module.css'

export type NoticeTone = 'neutral' | 'success' | 'warning' | 'danger'

export interface NoticeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode
  tone?: NoticeTone
}

export function Notice({ children, className, title, tone = 'neutral', ...props }: NoticeProps) {
  return (
    <Surface
      className={[styles.notice, className ?? ''].filter(Boolean).join(' ')}
      padding="sm"
      radius="sm"
      tone={tone === 'neutral' ? 'soft' : tone}
      {...props}
    >
      <Stack gap="xs">
        {title ? <Typography as="strong" size="body" weight="semibold">{title}</Typography> : null}
        <div className={styles.content}>{children}</div>
      </Stack>
    </Surface>
  )
}
