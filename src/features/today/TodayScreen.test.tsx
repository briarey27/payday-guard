import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ANONYMOUS_ACCESS_STATE,
  useAccessStore,
} from '@/app/access/access-store'
import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { TodayScreen } from '@/features/today/TodayScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'
import { addDays, formatDateForDisplay, todayKey } from '@/shared/lib/date'

const addBalanceCorrection = vi.fn()
const addCashMovement = vi.fn()
const addCategory = vi.fn()
const addCheckpoint = vi.fn()
const addOptionalExpense = vi.fn()
const deleteCategory = vi.fn()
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
  addCategory,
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
  deleteCategory,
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
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)
    store.dailyCheckIns = []
    store.financialCheckpoints = []
    store.checkpointOccurrenceResolutions = []
    store.snapshot = setupSnapshot
    addBalanceCorrection.mockResolvedValue(undefined)
    addCheckpoint.mockResolvedValue(undefined)
    recordGuidanceProgress.mockResolvedValue(undefined)
  })

  it('completes setup with only the current balance', async () => {
    const user = userEvent.setup()

    const { container, rerender } = renderTodayScreen()

    await user.type(screen.getByLabelText('Current balance'), '140')

    await user.click(screen.getByRole('button', { name: 'Save setup' }))

    await waitFor(() => {
      expect(addBalanceCorrection).toHaveBeenCalledWith({
        amount: 140,
        reason: 'initial_setup',
      })
    })
    expect(addCheckpoint).not.toHaveBeenCalled()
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

  it('starts setup without demo financial data and requires an explicit balance', async () => {
    const user = userEvent.setup()

    renderTodayScreen()

    expect(screen.getByLabelText('Current balance')).toHaveValue('')
    expect(screen.getByText(
      'You can set up recurring income and mandatory payments later in the “Events” tab.',
    )).toBeInTheDocument()
    expect(screen.queryByLabelText('Next monthly income amount')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('First mandatory payment')).not.toBeInTheDocument()

    const balance = screen.getByLabelText('Current balance')
    await user.click(screen.getByRole('button', { name: 'Save setup' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter the current balance.')
    expect(balance).toHaveAttribute('aria-invalid', 'true')
    expect(addBalanceCorrection).not.toHaveBeenCalled()

    await user.type(balance, '0')
    expect(balance).not.toHaveAttribute('aria-invalid')
    await user.click(screen.getByRole('button', { name: 'Save setup' }))
    expect(addBalanceCorrection).toHaveBeenCalledWith({
      amount: 0,
      reason: 'initial_setup',
    })
    expect(addCheckpoint).not.toHaveBeenCalled()
  })
})

describe('TodayScreen daily check-in', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)
    saveDailyCheckIn.mockResolvedValue(undefined)
    addCashMovement.mockResolvedValue(undefined)
    addCategory.mockImplementation(async (input: { name: string; kind: 'other' }) => {
      const category = {
        id: `custom-${input.name.toLocaleLowerCase().replaceAll(' ', '-')}`,
        name: input.name,
        kind: input.kind,
        isSystem: false,
      }
      store.categories = [...store.categories, category]
      return category
    })
    addOptionalExpense.mockResolvedValue(undefined)
    deleteCategory.mockImplementation(async (id: string) => {
      store.categories = store.categories.filter((category) => category.id !== id)
    })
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

  it('renders the next event as a compact two-row summary', () => {
    const nextEventDate = addDays(todayKey(), 7)
    store.financialCheckpoints = [{
      id: 'rent',
      title: 'Rent',
      kind: 'rent',
      effect: 'outflow',
      amount: 100,
      date: nextEventDate,
      recurrence: 'none',
      status: 'planned',
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    }]

    renderTodayScreen()

    const card = screen.getByText('Next event').closest('article')
    expect(card).not.toBeNull()

    const [headingRow, eventRow] = [...(card?.children ?? [])]
    expect(card?.children).toHaveLength(2)
    expect(headingRow).toHaveTextContent('Next event')
    expect(headingRow).toHaveTextContent(formatDateForDisplay(nextEventDate, 'en-US'))
    expect(eventRow).toHaveTextContent('Rent')
    expect(eventRow).toHaveTextContent('−100')
    expect(within(card as HTMLElement).queryByText('mandatory payment')).not.toBeInTheDocument()
  })

  it('shows a saved check-in and edits it instead of offering another new one', async () => {
    const user = userEvent.setup()

    const { container } = renderTodayScreen()

    await user.click(screen.getByRole('button', { name: /Test a purchase/ }))
    expect(screen.getByLabelText('Purchase amount')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close purchase check' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Test a purchase' })).not.toBeInTheDocument())
    expect(screen.queryByText('How did today go?')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Day result' }))
    expect(screen.getByRole('dialog', { name: "Update today's check-in" })).toBeInTheDocument()
    const amountInput = screen.getByLabelText('Amount spent')
    const slider = screen.getByRole('slider', { name: 'Approximate spending' })
    expect(amountInput).toHaveValue('25')
    expect(slider).toHaveValue('25')
    expect(slider).toHaveAttribute('max', '60')

    await user.clear(amountInput)
    await user.type(amountInput, '30')
    expect(screen.getByText('10 above the limit')).toBeInTheDocument()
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

    const dayResultButton = screen.getByRole('button', { name: 'Day result' })
    const purchaseButton = screen.getByRole('button', { name: 'Test a purchase' })
    const checkInAction = dayResultButton.closest('section')
    const purchaseAction = purchaseButton.closest('section')

    expect(checkInAction).not.toBeNull()
    expect(purchaseAction).not.toBeNull()
    expect(checkInAction?.parentElement).toBe(purchaseAction?.parentElement)
    expect(screen.queryByRole('slider', { name: 'Approximate spending' })).not.toBeInTheDocument()

    await user.click(dayResultButton)
    expect(screen.getByRole('dialog', { name: 'How did today go?' })).toBeInTheDocument()
    const slider = screen.getByRole('slider', { name: 'Approximate spending' })
    const amountInput = screen.getByLabelText('Amount spent')
    expect(slider).toHaveValue('20')
    expect(slider).toHaveAttribute('min', '0')
    expect(slider).toHaveAttribute('max', '60')
    expect(amountInput).toHaveValue('20')

    fireEvent.change(slider, { target: { value: '5' } })
    expect(amountInput).toHaveValue('5')
    expect(screen.getByText('15 below the limit')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close daily check-in' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'How did today go?' })).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Day result' }))
    expect(screen.getByRole('slider', { name: 'Approximate spending' })).toHaveValue('20')
    expect(screen.getByLabelText('Amount spent')).toHaveValue('20')

    await user.click(screen.getByRole('button', { name: 'Save check-in' }))

    expect(saveDailyCheckIn).toHaveBeenCalledWith({
      date: todayKey(),
      status: 'within_limit',
      dailyLimitSnapshot: 20,
    })
  })

  it('marks an invalid manual check-in amount without adding an inline error', async () => {
    const user = userEvent.setup()
    store.dailyCheckIns = []

    renderTodayScreen()

    await user.click(screen.getByRole('button', { name: 'Day result' }))
    const amountInput = screen.getByLabelText('Amount spent')
    await user.clear(amountInput)
    await user.click(screen.getByRole('button', { name: 'Save check-in' }))

    expect(screen.getByRole('alert')).toHaveTextContent("Enter today's spending amount.")
    expect(screen.getAllByText("Enter today's spending amount.")).toHaveLength(1)
    expect(amountInput).toHaveAttribute('aria-invalid', 'true')
  })

  it('replaces the check-in with quick categorized expense entry in detailed mode', async () => {
    const user = userEvent.setup()
    useAccessStore.setState({
      entitlementStatus: 'active',
      identityStatus: 'authenticated',
      tier: 'full',
    })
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
    expect(screen.queryByRole('button', { name: 'Day result' })).not.toBeInTheDocument()
    expect(screen.getByText('Spent 5 · 1 purchases')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add expense' }))

    expect(screen.getByRole('dialog', { name: 'Add today’s expense' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Amount')).toHaveFocus())
    expect(screen.getByRole('button', { name: 'Other' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Lunch' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Beauty' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sport' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Habits' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bars and restaurants' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add category' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete category' })).not.toBeInTheDocument()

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

  it('adds and deletes an unused personal expense category', async () => {
    const user = userEvent.setup()
    useAccessStore.setState({
      entitlementStatus: 'active',
      identityStatus: 'authenticated',
      tier: 'full',
    })
    store.settings = { ...DEFAULT_SETTINGS, calculationMode: 'detailed' }

    const view = renderTodayScreen()

    await user.click(screen.getByRole('button', { name: 'Add expense' }))
    await user.click(screen.getByRole('button', { name: 'Add category' }))

    const nameInput = screen.getByLabelText('Category name')
    await user.type(nameInput, 'Lunch')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(screen.getByRole('alert')).toHaveTextContent('A category with this name already exists.')
    expect(nameInput).toHaveAttribute('aria-invalid', 'true')
    expect(addCategory).not.toHaveBeenCalled()

    await user.clear(nameInput)
    await user.type(nameInput, 'Health')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(addCategory).toHaveBeenCalledWith({ name: 'Health', kind: 'other' })

    view.rerender(
      <LocaleProvider locale="en">
        <MemoryRouter>
          <TodayScreen />
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(screen.getByRole('button', { name: 'Health' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Delete category' }))
    expect(screen.getByText('Delete “Health”?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(deleteCategory).toHaveBeenCalledWith('custom-health')
    expect(screen.getByRole('button', { name: 'Other' })).toHaveAttribute('aria-pressed', 'true')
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

  it('marks an invalid purchase amount and uses a single transient alert', async () => {
    const user = userEvent.setup()

    renderTodayScreen()
    await user.click(screen.getByRole('button', { name: /Test a purchase/ }))
    await user.click(screen.getByRole('button', { name: 'Run check' }))

    const alert = screen.getByRole('alert')
    const amountInput = screen.getByLabelText('Purchase amount')
    const form = amountInput.closest('form')

    expect(alert).toHaveTextContent('Enter a purchase amount above 0.')
    expect(screen.getAllByText('Enter a purchase amount above 0.')).toHaveLength(1)
    expect(form).not.toContainElement(alert)
    expect(amountInput).toHaveAttribute('aria-invalid', 'true')

    await user.clear(amountInput)
    await user.type(amountInput, '25')
    expect(amountInput).not.toHaveAttribute('aria-invalid')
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

  it('saves borrowed money with a repayment defaulted to the next recurring income', async () => {
    const user = userEvent.setup()
    const nextIncomeDate = addDays(todayKey(), 10)
    store.financialCheckpoints = [{
      id: 'salary',
      title: 'Salary',
      kind: 'income',
      effect: 'inflow',
      amount: 100_000,
      dayOfMonth: Number(nextIncomeDate.slice(-2)),
      recurrence: 'monthly',
      status: 'planned',
      createdAt: `${todayKey()}T08:00:00.000Z`,
      updatedAt: `${todayKey()}T08:00:00.000Z`,
    }]

    renderTodayScreen()

    await user.click(screen.getByRole('button', { name: 'Money in' }))
    expect(screen.queryByLabelText('Repayment date')).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'This is borrowed money' }))

    const repaymentDate = screen.getByLabelText('Repayment date')
    expect(repaymentDate).toHaveValue(nextIncomeDate)
    expect(repaymentDate).toHaveAttribute('min', todayKey())

    await user.type(screen.getByLabelText('Amount'), '10000')
    await user.type(screen.getByLabelText('Note (optional)'), 'From a friend')
    await user.click(screen.getByRole('button', { name: 'Save movement' }))

    expect(addCashMovement).toHaveBeenCalledWith({
      direction: 'inflow',
      amount: 10_000,
      note: 'From a friend',
      borrowing: {
        repaymentDate: nextIncomeDate,
        repaymentTitle: 'Borrowing repayment',
      },
    })
  })

  it('deducts a one-time outflow from available financial protection', async () => {
    const user = userEvent.setup()
    store.snapshot = {
      ...store.snapshot!,
      minProjectedSurplus: 600_000,
    }

    renderTodayScreen()

    await user.click(screen.getByRole('button', { name: 'Money out' }))
    expect(screen.getByText('Available without lowering the daily limit: 600,000.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Amount'), '500000')
    await user.click(screen.getByRole('checkbox', { name: 'Deduct from financial protection' }))
    await user.type(screen.getByLabelText('Note (optional)'), 'Saved purchase')
    await user.click(screen.getByRole('button', { name: 'Save movement' }))

    expect(addCashMovement).toHaveBeenCalledWith({
      direction: 'outflow',
      amount: 500_000,
      note: 'Saved purchase',
      fundingSource: 'financial_protection',
    })
  })

  it('rejects an outflow above the available financial protection', async () => {
    const user = userEvent.setup()
    store.snapshot = {
      ...store.snapshot!,
      minProjectedSurplus: 100_000,
    }

    renderTodayScreen()

    await user.click(screen.getByRole('button', { name: 'Money out' }))
    await user.type(screen.getByLabelText('Amount'), '500000')
    await user.click(screen.getByRole('checkbox', { name: 'Deduct from financial protection' }))
    await user.click(screen.getByRole('button', { name: 'Save movement' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Only 100,000 is available in financial protection.')
    expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true')
    expect(addCashMovement).not.toHaveBeenCalled()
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
