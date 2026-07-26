import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import surfaceStyles from '@/shared/ui/Surface.module.css'
import { TransientNotice } from '@/shared/ui/TransientNotice'

describe('TransientNotice', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders through a body portal and disappears after a short delay', () => {
    vi.useFakeTimers()
    const onDismiss = vi.fn()
    const { container } = render(
      <TransientNotice message="Balance updated" onDismiss={onDismiss} />,
    )

    const status = screen.getByRole('status')

    expect(container).not.toContainElement(status)
    expect(document.body).toContainElement(status)
    expect(status).toHaveAttribute('aria-live', 'polite')

    act(() => {
      vi.advanceTimersByTime(2200)
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('uses assertive announcements and danger styling for transient errors', () => {
    render(<TransientNotice message="Unable to save" role="alert" />)

    const alert = screen.getByRole('alert')

    expect(alert).toHaveAttribute('aria-live', 'assertive')
    expect(alert).toHaveClass(surfaceStyles.danger)
  })
})
