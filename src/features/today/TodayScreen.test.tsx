import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { TodayScreen } from '@/features/today/TodayScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'
import { todayKey } from '@/shared/lib/date'

const addBalanceCorrection = vi.fn()
const addCashMovement = vi.fn()
const addCheckpoint = vi.fn()
const addOptionalExpense = vi.fn()
const recordGuidanceProgress = vi.fn()
const saveDailyCheckIn = vi.fn()
const resolveCheckpointOccurrence = vi.fn()
const resolveGoalContribution = vi.fn()
const clearAffordabilityResult = vi.fn()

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
    startDate: '2026-06-14',
    endDate: '2026-07-19',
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
  today: '2026-06-14',
  warningReasons: [],
} satisfies CalculationSnapshot

const store: AppStore = {
  actionErrorMessage: null,
  addBalanceCorrection,
  addCashMovement,
  addCategory: vi.fn(),
  addCheckpoint,
  addOptionalExpense,
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections: [],
  cashMovements: [],
  categories: [],
  checkpointOccurrenceResolutions: [],
  clearAffordabilityResult,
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
  initialize: vi.fn(),
  isCheckingAffordability: false,
  isSaving: false,
  optionalExpenses: [],
  refresh: vi.fn(),
  recordGuidanceProgress,
  resetAppData: vi.fn(),
  resolveCheckpointOccurrence,
  resolveGoalContribution,
  saveDailyCheckIn,
  settings: DEFAULT_SETTINGS,
  simulatePurchase: vi.fn(),
  snapshot: setupSnapshot,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction: vi.fn(),
}

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderTodayScreen() {
  return render(
    <LocaleProvider locale="en">
      <MemoryRouter>
        <TodayScreen />
      </MemoryRouter>
    </LocaleProvider>,
  )
}

describe('TodayScreen setup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store.dailyCheckIns = []
    store.snapshot = setupSnapshot
    addBalanceCorrection.mockResolvedValue(undefined)
    addCheckpoint.mockResolvedValue(undefined)
    recordGuidanceProgress.mockResolvedValue(undefined)
  })

  it('saves first income and mandatory payment as monthly checkpoints', async () => {
    const user = userEvent.setup()

    const { container, rerender } = renderTodayScreen()

    await user.clear(screen.getByLabelText('Current balance'))
    await user.type(screen.getByLabelText('Current balance'), '140')
    await user.clear(screen.getByLabelText('Next monthly income amount'))
    await user.type(screen.getByLabelText('Next monthly income amount'), '120')
    await user.clear(screen.getByLabelText('Next monthly income date'))
    await user.type(screen.getByLabelText('Next monthly income date'), '2026-06-20')
    await user.clear(screen.getByLabelText('Monthly payment amount'))
    await user.type(screen.getByLabelText('Monthly payment amount'), '95')
    await user.clear(screen.getByLabelText('Next monthly payment date'))
    await user.type(screen.getByLabelText('Next monthly payment date'), '2026-06-15')

    await user.click(screen.getByRole('button', { name: 'Save setup' }))

    await waitFor(() => {
      expect(addCheckpoint).toHaveBeenCalledTimes(2)
    })
    expect(addBalanceCorrection).toHaveBeenCalledWith({
      amount: 140,
      reason: 'initial_setup',
    })
    expect(addCheckpoint).toHaveBeenNthCalledWith(1, expect.objectContaining({
      amount: 120,
      dayOfMonth: 20,
      effect: 'inflow',
      recurrence: 'monthly',
    }))
    expect(addCheckpoint).toHaveBeenNthCalledWith(2, expect.objectContaining({
      amount: 95,
      dayOfMonth: 15,
      effect: 'outflow',
      recurrence: 'monthly',
    }))
    expect(recordGuidanceProgress).toHaveBeenCalledWith({
      campaignId: 'setup-completed',
      version: 1,
      status: 'completed',
    })

    store.snapshot = {
      ...setupSnapshot,
      currentBalance: 140,
      dailySafeLimit: 5,
      dailySafeToSpend: 5,
      dangerReasons: [],
      riskLevel: 'safe',
      setupIncomplete: false,
      warningReasons: [],
    }
    rerender(
      <LocaleProvider locale="en">
        <MemoryRouter>
          <TodayScreen />
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(screen.queryByText('Setup saved.')).not.toBeInTheDocument()
    expect(container.querySelector('aside')).not.toBeInTheDocument()
  })
})

describe('TodayScreen daily check-in', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    saveDailyCheckIn.mockResolvedValue(undefined)
    addCashMovement.mockResolvedValue(undefined)
    addOptionalExpense.mockResolvedValue(undefined)
    store.settings = DEFAULT_SETTINGS
    store.categories = SYSTEM_CATEGORIES
    store.optionalExpenses = []
    store.snapshot = {
      ...setupSnapshot,
      currentBalance: 500,
      dailySafeLimit: 20,
      dailySafeToSpend: 20,
      dangerReasons: [],
      riskLevel: 'safe',
      setupIncomplete: false,
    }
    store.dailyCheckIns = [{
      id: `daily-check-in:${todayKey()}`,
      date: todayKey(),
      recordedAt: `${todayKey()}T20:00:00.000Z`,
      status: 'over_limit',
      dailyLimitSnapshot: 20,
      deltaAmount: 5,
      estimatedSpendAmount: 25,
      createdAt: `${todayKey()}T20:00:00.000Z`,
      updatedAt: `${todayKey()}T20:00:00.000Z`,
    }]
    store.financialCheckpoints = []
  })

  it('shows financial protection only when it covers at least one month of mandatory payments', () => {
    store.snapshot = {
      ...store.snapshot!,
      minProjectedSurplus: 1000,
      recurringMonthly: {
        ...store.snapshot!.recurringMonthly,
        outflowTotal: 30,
      },
    }

    const { rerender } = renderTodayScreen()

    expect(screen.getByLabelText('Your cushion covers about 33.3 months of mandatory payments')).toHaveTextContent('Cushion ≈33.3 mo.')
    expect(screen.getByText('plan works')).toBeInTheDocument()
    expect(screen.queryByText('Protected')).not.toBeInTheDocument()
    expect(screen.queryByText('Until the next checkpoint')).not.toBeInTheDocument()

    store.snapshot = {
      ...store.snapshot,
      minProjectedSurplus: 29.99,
    }
    rerender(
      <LocaleProvider locale="en">
        <MemoryRouter>
          <TodayScreen />
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(screen.queryByText(/Your cushion covers/)).not.toBeInTheDocument()
  })

  it('keeps a persistent plan problem inside the hero card', () => {
    store.financialCheckpoints = [{
      id: 'rent',
      title: 'Rent',
      kind: 'rent',
      effect: 'outflow',
      amount: 500,
      dayOfMonth: 26,
      recurrence: 'monthly',
      status: 'planned',
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    }]
    store.snapshot = {
      ...store.snapshot!,
      dailySafeLimit: 0,
      dailySafeToSpend: 0,
      dangerReasons: ['Projected balance turns negative on 2026-07-26.'],
      firstNegativeDate: '2026-07-26',
      firstRiskyDate: '2026-07-26',
      forecast: [{
        date: '2026-07-26',
        startingBalance: 100,
        inflowsTotal: 0,
        outflowsTotal: 500,
        optionalExpensesTotal: 0,
        targetReserveRequired: 0,
        overdueProtectedTotal: 0,
        discretionarySpend: 0,
        endingBalance: -400,
        availableSurplus: -400,
        projectedSurplus: -400,
        checkpointIds: ['rent'],
        isRisky: true,
      }],
      riskLevel: 'danger',
    }

    renderTodayScreen()

    const issue = screen.getByText(/Short by 400 for “Rent”/)
    const hero = screen.getByText('Safe to spend today').closest('article')

    expect(hero).not.toBeNull()
    expect(hero).toContainElement(issue)
    expect(screen.queryByText('Monthly plan shortfall')).not.toBeInTheDocument()
  })

  it('shows a saved check-in and edits it instead of offering another new one', async () => {
    const user = userEvent.setup()

    const { container } = renderTodayScreen()

    await user.click(screen.getByRole('button', { name: /Test a purchase/ }))
    expect(screen.getByLabelText('Purchase amount')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close purchase check' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Test a purchase' })).not.toBeInTheDocument())
    expect(screen.getByText("Today's check-in is saved")).toBeInTheDocument()
    expect(screen.getByText('Overspent by 5.')).toBeInTheDocument()
    expect(screen.queryByText('How did today go?')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit check-in' }))
    expect(screen.getByRole('dialog', { name: "Update today's check-in" })).toBeInTheDocument()
    const deltaInput = screen.getByLabelText('Roughly how much over?')
    await user.clear(deltaInput)
    await user.type(deltaInput, '10')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(saveDailyCheckIn).toHaveBeenCalledWith({
      date: todayKey(),
      status: 'over_limit',
      dailyLimitSnapshot: 20,
      deltaAmount: 10,
    })
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Check-in saved.')
    expect(container).not.toContainElement(status)
  })

  it('opens a new daily check-in in a modal and clears unfinished input after closing', async () => {
    const user = userEvent.setup()
    store.dailyCheckIns = []

    renderTodayScreen()

    const checkInCard = screen.getByText('How did today go?').closest('section')
    expect(checkInCard).not.toBeNull()
    expect(within(checkInCard as HTMLElement).getByRole('button', { name: 'Check in' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Spent less/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Check in' }))
    expect(screen.getByRole('dialog', { name: 'How did today go?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Spent less/ }))
    const deltaInput = screen.getByLabelText('Roughly how much less?')
    await user.clear(deltaInput)
    await user.type(deltaInput, '15')
    await user.click(screen.getByRole('button', { name: 'Close daily check-in' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'How did today go?' })).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Check in' }))
    expect(screen.queryByLabelText('Roughly how much less?')).not.toBeInTheDocument()
  })

  it('replaces the check-in with quick categorized expense entry in detailed mode', async () => {
    const user = userEvent.setup()
    store.settings = { ...DEFAULT_SETTINGS, calculationMode: 'detailed' }
    store.snapshot = {
      ...store.snapshot!,
      dailySafeLimit: 18,
      dailySafeToSpend: 13,
    }
    store.optionalExpenses = [{
      id: 'expense-1',
      amount: 5,
      date: todayKey(),
      dateTime: `${todayKey()}T10:00:00.000Z`,
      categoryId: 'groceries',
      necessity: 'essential',
      dailyLimitSnapshot: 18,
      createdAt: `${todayKey()}T10:00:00.000Z`,
      updatedAt: `${todayKey()}T10:00:00.000Z`,
    }]

    renderTodayScreen()

    expect(screen.getByText('13')).toBeInTheDocument()
    expect(screen.getByText('remaining today')).toBeInTheDocument()
    expect(screen.queryByText('How did today go?')).not.toBeInTheDocument()
    expect(screen.getByText('Spent 5 · 1 purchases')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add expense' }))

    expect(screen.getByRole('dialog', { name: 'Add today’s expense' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Amount')).toHaveFocus())
    expect(screen.getByRole('button', { name: 'Other' })).toHaveAttribute('aria-pressed', 'true')

    await user.type(screen.getByLabelText('Amount'), '7,5')
    expect(screen.getByLabelText('Amount')).toHaveValue('7.5')
    await user.click(screen.getByRole('button', { name: 'Save expense' }))

    expect(addOptionalExpense).toHaveBeenCalledWith({
      amount: 7.5,
      date: todayKey(),
      dateTime: expect.any(String),
      categoryId: 'other',
      necessity: 'unknown',
      dailyLimitSnapshot: 18,
    })
  })

  it('selects the default zero and resets the purchase form after closing', async () => {
    const user = userEvent.setup()

    renderTodayScreen()

    await user.click(screen.getByRole('button', { name: /Test a purchase/ }))
    const amountInput = screen.getByLabelText('Purchase amount') as HTMLInputElement

    fireEvent.focus(amountInput)
    expect(amountInput.selectionStart).toBe(0)
    expect(amountInput.selectionEnd).toBe(1)

    await user.type(amountInput, '125')
    expect(amountInput).toHaveValue('125')

    await user.click(screen.getByRole('button', { name: 'Close purchase check' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Test a purchase' })).not.toBeInTheDocument())

    expect(clearAffordabilityResult).toHaveBeenCalledOnce()

    await user.click(screen.getByRole('button', { name: /Test a purchase/ }))
    expect(screen.getByLabelText('Purchase amount')).toHaveValue('0')
  })

  it('saves a one-time income from the quick Dashboard action', async () => {
    const user = userEvent.setup()

    const { container } = renderTodayScreen()

    expect(screen.getByText('Safe to spend today').tagName).toBe('P')
    expect(container.querySelector('svg')).not.toBeInTheDocument()

    const moneyInButton = screen.getByRole('button', { name: 'Money in' })
    expect(moneyInButton).toHaveAttribute('aria-pressed', 'false')
    await user.click(moneyInButton)
    expect(screen.getByRole('dialog', { name: 'Money in' })).toBeInTheDocument()
    expect(moneyInButton).toHaveAttribute('aria-pressed', 'true')
    const amountInput = screen.getByLabelText('Amount')
    expect(amountInput).not.toHaveFocus()
    await user.type(amountInput, '250')
    await user.type(screen.getByLabelText('Note (optional)'), 'Refund')
    await user.click(screen.getByRole('button', { name: 'Save movement' }))

    expect(addCashMovement).toHaveBeenCalledWith({
      direction: 'inflow',
      amount: 250,
      note: 'Refund',
    })
  })

  it('clears an unfinished one-time movement after the modal closes', async () => {
    const user = userEvent.setup()

    renderTodayScreen()

    const moneyOutButton = screen.getByRole('button', { name: 'Money out' })
    await user.click(moneyOutButton)
    await user.type(screen.getByLabelText('Amount'), '75')
    await user.type(screen.getByLabelText('Note (optional)'), 'Taxi')
    await user.click(screen.getByRole('button', { name: 'Close money movement' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Money out' })).not.toBeInTheDocument())
    expect(moneyOutButton).toHaveAttribute('aria-pressed', 'false')

    await user.click(moneyOutButton)
    expect(screen.getByLabelText('Amount')).toHaveValue('')
    expect(screen.getByLabelText('Note (optional)')).toHaveValue('')
  })
})
