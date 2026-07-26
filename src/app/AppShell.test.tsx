import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppShell } from '@/app/AppShell'
import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const initialize = vi.fn()

const setupSnapshot = {
  activeTargetReserve: null,
  balanceConfidence: 'unknown',
  currentBalance: 0,
  dailySafeLimit: 0,
  dailySafeToSpend: 0,
  dangerReasons: ['Current balance is missing.'],
  divisor: 1,
  firstNegativeDate: null,
  firstRiskyDate: null,
  forecast: [],
  missedCheckInDates: [],
  minProjectedSurplus: 0,
  overduePlannedOutflows: [],
  planningWindow: {
    mode: 'fallback',
    startDate: '2026-07-14',
    endDate: '2026-08-18',
    daysUntilEnd: 35,
    nextInflowDate: null,
  },
  protectedAmount: 0,
  recurringMonthly: {
    incomeTotal: 0,
    outflowTotal: 0,
    targetReserveTotal: 0,
    net: 0,
    shortfall: 0,
  },
  riskLevel: 'danger',
  setupIncomplete: true,
  shouldAskForBalanceCorrection: true,
  today: '2026-07-14',
  warningReasons: [],
} satisfies CalculationSnapshot

const store: AppStore = {
  actionErrorMessage: null,
  addBalanceCorrection: vi.fn(),
  addCashMovement: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint: vi.fn(),
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections: [],
  cashMovements: [],
  categories: [],
  checkpointOccurrenceResolutions: [],
  clearAffordabilityResult: vi.fn(),
  dailyCheckIns: [],
  deleteCategory: vi.fn(),
  deleteCheckpoint: vi.fn(),
  errorMessage: null,
  exportBackupJson: vi.fn(),
  exportCsv: vi.fn(),
  financialCheckpoints: [],
  guidanceProgress: [],
  historyUndoEntries: [],
  importBackupJson: vi.fn(),
  initialize,
  isCheckingAffordability: false,
  isSaving: false,
  optionalExpenses: [],
  refresh: vi.fn(),
  recordGuidanceProgress: vi.fn(),
  resetAppData: vi.fn(),
  resolveCheckpointOccurrence: vi.fn(),
  resolveGoalContribution: vi.fn(),
  saveDailyCheckIn: vi.fn(),
  settings: DEFAULT_SETTINGS,
  simulatePurchase: vi.fn(),
  snapshot: null,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction: vi.fn(),
}

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function LocationProbe() {
  const location = useLocation()

  return <output data-testid="location">{location.pathname}</output>
}

function renderAppShell(route = '/kept-location') {
  return render(
    <LocaleProvider locale="en">
      <MemoryRouter initialEntries={[route]}>
        <AppShell />
        <LocationProbe />
      </MemoryRouter>
    </LocaleProvider>,
  )
}

function setViewportScroll(viewport: HTMLElement, scrollLeft: number, clientWidth = 320) {
  Object.defineProperties(viewport, {
    clientWidth: { configurable: true, value: clientWidth },
    scrollLeft: { configurable: true, value: scrollLeft, writable: true },
  })
}

function setScreenOffsets(offsets: number[]) {
  const pages = [
    screen.getByTestId('screen-page-dashboard'),
    screen.getByTestId('screen-page-forecast'),
    screen.getByTestId('screen-page-events'),
  ]

  pages.forEach((page, index) => {
    Object.defineProperty(page, 'offsetLeft', {
      configurable: true,
      value: offsets[index] ?? 0,
    })
  })
}

describe('AppShell mobile navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store.guidanceProgress = []
    store.actionErrorMessage = null
    store.settings = DEFAULT_SETTINGS
    store.snapshot = null
  })

  it('shows action errors in the global notification portal', () => {
    store.actionErrorMessage = 'Unable to save changes.'

    const { container } = renderAppShell()
    const alert = screen.getByRole('alert')

    expect(alert).toHaveTextContent('Unable to save changes.')
    expect(container).not.toContainElement(alert)
  })

  it('opens settings in a bottom sheet from any app screen', async () => {
    const user = userEvent.setup()

    renderAppShell()

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Settings' }))

    expect(await screen.findByRole('dialog', { name: 'Settings' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Export or import JSON' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close settings' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument()
    })
  })

  it('opens history from the floating menu', async () => {
    const user = userEvent.setup()

    renderAppShell()
    await user.click(screen.getByRole('button', { name: 'History' }))

    expect(await screen.findByRole('dialog', { name: 'History' })).toBeInTheDocument()
    expect(await screen.findByText('No check-ins or corrections yet.')).toBeInTheDocument()
  })

  it('settles native horizontal scrolling on the adjacent panel without changing the URL', () => {
    renderAppShell()
    const main = screen.getByRole('main')
    const track = screen.getByTestId('screen-track')

    expect(screen.getByTestId('screen-page-dashboard')).toHaveAttribute('aria-hidden', 'false')
    expect(screen.getByTestId('screen-page-forecast')).toHaveAttribute('aria-hidden', 'true')

    expect(track).not.toHaveAttribute('data-dragging')
    expect(track.style.transform).toBe('')

    setScreenOffsets([24, 360, 696])
    setViewportScroll(main, 336)
    fireEvent.scroll(main)
    fireEvent(main, new Event('scrollend'))

    expect(screen.getByRole('heading', { name: 'Forecast' })).toBeInTheDocument()
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.getByTestId('screen-page-dashboard')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByTestId('screen-page-forecast')).toHaveAttribute('aria-hidden', 'false')
    expect(screen.getByTestId('location')).toHaveTextContent('/kept-location')
  })

  it('moves navigation indicators continuously with the horizontal viewport', () => {
    renderAppShell()
    const main = screen.getByRole('main')
    const shell = main.parentElement
    const todayTab = screen.getByRole('tab', { name: 'Today' })

    setScreenOffsets([24, 360, 696])
    setViewportScroll(main, 168)
    fireEvent.scroll(main)

    expect(shell?.style.getPropertyValue('--screen-progress')).toBe('0.5')
    expect(todayTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
  })

  it('keeps the active panel when vertical scrolling does not move the horizontal viewport', () => {
    renderAppShell()
    const main = screen.getByRole('main')

    setViewportScroll(main, 0)
    fireEvent.scroll(main)
    fireEvent(main, new Event('scrollend'))

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
  })

  it('settles after scroll inactivity when scrollend is unavailable', () => {
    vi.useFakeTimers()

    try {
      renderAppShell()
      const main = screen.getByRole('main')

      setScreenOffsets([24, 360, 696])
      setViewportScroll(main, 672)
      fireEvent.scroll(main)

      act(() => vi.advanceTimersByTime(120))

      expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument()
      expect(screen.getByText('3 / 3')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('switches screens through the header tabs', async () => {
    const user = userEvent.setup()

    renderAppShell()

    const primaryTabs = screen.getByRole('tablist', { name: 'Primary' })
    const todayTab = screen.getByRole('tab', { name: 'Today' })
    const eventsTab = screen.getByRole('tab', { name: 'Events' })
    const main = screen.getByRole('main')
    const scrollTo = vi.fn()

    setViewportScroll(main, 0)
    setScreenOffsets([24, 360, 696])
    Object.defineProperty(main, 'scrollTo', { configurable: true, value: scrollTo })

    expect(primaryTabs).toHaveAttribute('aria-orientation', 'horizontal')
    expect(todayTab).toHaveAttribute('aria-selected', 'true')

    await user.click(eventsTab)

    expect(eventsTab).toHaveAttribute('aria-selected', 'true')
    expect(todayTab).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument()
    expect(screen.getByTestId('screen-page-events')).toHaveAttribute('aria-hidden', 'false')
    expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', left: 672 })
  })

  it('shows the optional display name in the stationary header', () => {
    store.settings = { ...DEFAULT_SETTINGS, displayName: 'Alex' }

    renderAppShell()

    expect(screen.getByText('Payday Guard · Alex')).toBeInTheDocument()
  })

  it('opens non-dismissible language and theme settings before financial setup', async () => {
    store.snapshot = setupSnapshot
    store.guidanceProgress = [{
      id: 'welcome@1',
      campaignId: 'welcome',
      version: 1,
      status: 'completed',
      shownAt: '2026-07-14T10:00:00.000Z',
      updatedAt: '2026-07-14T10:00:00.000Z',
    }]

    renderAppShell()

    expect(await screen.findByRole('dialog', { name: 'Choose your language and theme' })).toBeInTheDocument()
    expect(screen.getByLabelText('Language')).toBeVisible()
    expect(screen.getByText('Dark')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Close settings' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Drag down to close' })).not.toBeInTheDocument()
  })
})
