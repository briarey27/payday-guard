import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { TodayScreen } from '@/features/today/TodayScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const addBalanceCorrection = vi.fn()
const addCheckpoint = vi.fn()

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

const store = {
  actionErrorMessage: null,
  addBalanceCorrection,
  addCategory: vi.fn(),
  addCheckpoint,
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections: [],
  categories: [],
  clearAffordabilityResult: vi.fn(),
  dailyCheckIns: [],
  deleteCategory: vi.fn(),
  deleteCheckpoint: vi.fn(),
  errorMessage: null,
  exportBackupJson: vi.fn(),
  financialCheckpoints: [],
  importBackupJson: vi.fn(),
  initialize: vi.fn(),
  isCheckingAffordability: false,
  isSaving: false,
  optionalExpenses: [],
  refresh: vi.fn(),
  resetAppData: vi.fn(),
  saveDailyCheckIn: vi.fn(),
  settings: DEFAULT_SETTINGS,
  simulatePurchase: vi.fn(),
  snapshot: setupSnapshot,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
} satisfies AppStore

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderTodayScreen() {
  render(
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
    addBalanceCorrection.mockResolvedValue(undefined)
    addCheckpoint.mockResolvedValue(undefined)
  })

  it('saves first income and protected payment as monthly checkpoints', async () => {
    const user = userEvent.setup()

    renderTodayScreen()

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
  })
})
