import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Notice, type NoticeTone } from '@/shared/ui/Notice'
import { Typography } from '@/shared/ui/Typography'

import styles from './TransientNotice.module.css'

const DEFAULT_DURATION_MS = 2200
const EXIT_DURATION_MS = 180
const VIEWPORT_ID = 'payday-guard-toast-viewport'

export type TransientNoticeRole = 'alert' | 'status'

export interface TransientNoticeState {
  message: string
  role: TransientNoticeRole
}

interface TransientNoticeProps {
  durationMs?: number
  message: string | null
  role?: TransientNoticeRole
  tone?: NoticeTone
  onDismiss?: () => void
}

interface TransientNoticeItemProps extends Omit<TransientNoticeProps, 'message'> {
  message: string
}

function getToastViewport() {
  const existingViewport = document.getElementById(VIEWPORT_ID)
  const viewport = existingViewport ?? document.createElement('div')

  viewport.id = VIEWPORT_ID
  viewport.className = styles.viewport

  if (!existingViewport) {
    document.body.append(viewport)
  }

  return viewport
}

function TransientNoticeItem({
  durationMs = DEFAULT_DURATION_MS,
  message,
  onDismiss,
  role = 'status',
  tone,
}: TransientNoticeItemProps) {
  const [isLeaving, setIsLeaving] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const onDismissRef = useRef(onDismiss)

  useEffect(() => {
    onDismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    const exitTimer = globalThis.setTimeout(
      () => setIsLeaving(true),
      Math.max(0, durationMs - EXIT_DURATION_MS),
    )
    const dismissTimer = globalThis.setTimeout(() => {
      setIsVisible(false)
      onDismissRef.current?.()
    }, durationMs)

    return () => {
      globalThis.clearTimeout(exitTimer)
      globalThis.clearTimeout(dismissTimer)
    }
  }, [durationMs])

  if (!isVisible) {
    return null
  }

  return createPortal(
    <Notice
      aria-atomic="true"
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      className={[styles.toast, isLeaving ? styles.toastLeaving : ''].filter(Boolean).join(' ')}
      role={role}
      tone={tone ?? (role === 'alert' ? 'danger' : 'success')}
    >
      <Typography as="p" className={styles.message} weight="semibold">{message}</Typography>
    </Notice>,
    getToastViewport(),
  )
}

export function TransientNotice({ message, ...props }: TransientNoticeProps) {
  if (!message || typeof document === 'undefined') {
    return null
  }

  return <TransientNoticeItem key={message} message={message} {...props} />
}
