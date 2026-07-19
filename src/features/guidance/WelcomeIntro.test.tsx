import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { WelcomeIntro } from '@/features/guidance/WelcomeIntro'

describe('WelcomeIntro', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: false })),
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('stays open after the animation and closes only through the start action', () => {
    const onStart = vi.fn()

    render(
      <WelcomeIntro
        body="Welcome body"
        startLabel="Let's get started"
        title="Welcome title"
        onStart={onStart}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'Welcome title' })).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(3000))

    expect(onStart).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Welcome title' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: "Let's get started" }))

    expect(onStart).toHaveBeenCalledOnce()
  })

  it('keeps keyboard focus on its only action', () => {
    render(
      <WelcomeIntro
        body="Welcome body"
        startLabel="Let's get started"
        title="Welcome title"
        onStart={vi.fn()}
      />,
    )

    act(() => vi.advanceTimersByTime(950))
    const startButton = screen.getByRole('button', { name: "Let's get started" })
    expect(startButton).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Tab' })
    expect(startButton).toHaveFocus()
  })
})
