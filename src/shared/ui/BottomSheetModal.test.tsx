import { act, useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

  it('portals the sheet outside a transformed screen track', () => {
    const onOpenChange = vi.fn()

    render(
      <div data-testid="transformed-track" style={{ transform: 'translate3d(-200%, 0, 0)' }}>
        <BottomSheetModal open title="New event" onOpenChange={onOpenChange}>
          <p>Event form</p>
        </BottomSheetModal>
      </div>,
    )

    const track = screen.getByTestId('transformed-track')
    const dialog = screen.getByRole('dialog', { name: 'New event' })

    expect(track).not.toContainElement(dialog)
    expect(document.body).toContainElement(dialog)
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

  it('uses the pointer release position for a fast downward drag', () => {
    const onOpenChange = vi.fn()

    render(
      <BottomSheetModal open title="Fast drag sheet" onOpenChange={onOpenChange}>
        <button type="button">Action</button>
      </BottomSheetModal>,
    )

    const handle = screen.getByRole('button', { name: 'Drag down to close' })
    fireEvent.pointerDown(handle, { clientY: 10, pointerId: 2 })
    fireEvent.pointerMove(handle, { clientY: 120, pointerId: 2 })
    fireEvent.pointerUp(handle, { clientY: 120, pointerId: 2 })

    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('allows the drag handle button to close the sheet from the keyboard', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <BottomSheetModal open title="Keyboard sheet" onOpenChange={onOpenChange}>
        <button type="button">Action</button>
      </BottomSheetModal>,
    )

    const handle = screen.getByRole('button', { name: 'Drag down to close' })
    handle.focus()
    await user.keyboard('{Enter}')

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('keeps the sheet mounted while the close animation runs', () => {
    vi.useFakeTimers()
    const onAfterClose = vi.fn()
    function ModalHarness() {
      const [open, setOpen] = useState(true)

      return (
        <BottomSheetModal
          open={open}
          title="Edit payment"
          onAfterClose={onAfterClose}
          onOpenChange={setOpen}
        >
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
    expect(onAfterClose).toHaveBeenCalledOnce()
  })

  it('moves focus into the sheet, traps it, and restores the trigger focus', async () => {
    const user = userEvent.setup()

    function ModalHarness() {
      const [open, setOpen] = useState(false)

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open payment</button>
          <BottomSheetModal open={open} title="Edit payment" onOpenChange={setOpen}>
            <button type="button">First action</button>
            <button type="button">Last action</button>
          </BottomSheetModal>
        </>
      )
    }

    render(<ModalHarness />)
    const trigger = screen.getByRole('button', { name: 'Open payment' })

    await user.click(trigger)

    const dialog = await screen.findByRole('dialog', { name: 'Edit payment' })
    await waitFor(() => expect(dialog).toHaveFocus())

    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Last action' })).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('button', { name: 'Drag down to close' })).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('cannot be dismissed when it contains a required onboarding step', () => {
    const onOpenChange = vi.fn()

    render(
      <BottomSheetModal dismissible={false} open title="Choose language" onOpenChange={onOpenChange}>
        <button type="button">Continue</button>
      </BottomSheetModal>,
    )

    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Drag down to close' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close modal backdrop' })).not.toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
