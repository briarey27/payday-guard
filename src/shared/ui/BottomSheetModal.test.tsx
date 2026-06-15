import { act, useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'

describe('BottomSheetModal', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders a mobile sheet and closes on Escape', () => {
    const onOpenChange = vi.fn()

    render(
      <BottomSheetModal open title="Edit payment" onOpenChange={onOpenChange}>
        <p>Payment form</p>
      </BottomSheetModal>,
    )

    expect(screen.getByRole('dialog', { name: 'Edit payment' })).toHaveAttribute('data-state', 'opening')

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('closes when the drag handle is swiped down', () => {
    const onOpenChange = vi.fn()

    render(
      <BottomSheetModal open title="Edit payment" onOpenChange={onOpenChange}>
        <p>Payment form</p>
      </BottomSheetModal>,
    )

    const handle = screen.getByRole('button', { name: 'Drag down to close' })

    fireEvent.pointerDown(handle, { clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(handle, { clientY: 160, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientY: 160, pointerId: 1 })

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('keeps the sheet mounted while the close animation runs', () => {
    vi.useFakeTimers()
    function ModalHarness() {
      const [open, setOpen] = useState(true)

      return (
        <BottomSheetModal open={open} title="Edit payment" onOpenChange={setOpen}>
          <p>Payment form</p>
        </BottomSheetModal>
      )
    }

    render(<ModalHarness />)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.getByRole('dialog', { name: 'Edit payment' })).toHaveAttribute('data-state', 'closing')

    act(() => {
      vi.advanceTimersByTime(260)
    })

    expect(screen.queryByRole('dialog', { name: 'Edit payment' })).not.toBeInTheDocument()
  })
})
