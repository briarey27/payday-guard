import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { GuidanceController } from '@/features/guidance/GuidanceController'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const recordGuidanceProgress = vi.hoisted(() => vi.fn())
const store = vi.hoisted(() => ({
  guidanceProgress: [{
    id: 'welcome@1',
    campaignId: 'welcome',
    version: 1,
    status: 'completed' as const,
    shownAt: '2026-07-14T10:00:00.000Z',
    updatedAt: '2026-07-14T10:00:00.000Z',
  }, {
    id: 'setup-completed@1',
    campaignId: 'setup-completed',
    version: 1,
    status: 'completed' as const,
    shownAt: '2026-07-14T10:00:00.000Z',
    updatedAt: '2026-07-14T10:00:00.000Z',
  }],
  recordGuidanceProgress,
  snapshot: { setupIncomplete: false },
  status: 'ready',
}))

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store as unknown as AppStore)),
}))

class ResizeObserverStub {
  disconnect() {}
  observe() {}
}

describe('GuidanceController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    recordGuidanceProgress.mockReturnValue(new Promise(() => undefined))
    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      value: ResizeObserverStub,
    })
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    })
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('scrolls to the scheduled anchor and persists closing the coachmark', async () => {
    const user = userEvent.setup()

    render(
      <LocaleProvider locale="ru">
        <div data-guide-anchor="dashboard.safe-limit">100</div>
        <GuidanceController
          activeSurface="dashboard"
          surfaceSettled
          onRequestSurface={vi.fn()}
        />
      </LocaleProvider>,
    )

    expect(await screen.findByRole('dialog', { name: 'Ваш безопасный лимит на сегодня' })).toBeInTheDocument()
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Закрыть' }))

    await waitFor(() => {
      expect(recordGuidanceProgress).toHaveBeenCalledWith({
        campaignId: 'safe-limit-intro',
        version: 1,
        status: 'dismissed',
      })
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('waits for a delayed target instead of dropping the scheduled coachmark', async () => {
    vi.useFakeTimers()
    const controller = (
      <GuidanceController
        activeSurface="dashboard"
        surfaceSettled
        onRequestSurface={vi.fn()}
      />
    )
    const { rerender } = render(
      <LocaleProvider locale="ru">
        {controller}
      </LocaleProvider>,
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100)
    })

    rerender(
      <LocaleProvider locale="ru">
        <div data-guide-anchor="dashboard.safe-limit">100</div>
        {controller}
      </LocaleProvider>,
    )
    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(screen.getByRole('dialog', { name: 'Ваш безопасный лимит на сегодня' })).toBeInTheDocument()
  })
})
