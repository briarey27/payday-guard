import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { calculateFinancialSnapshot } from '@/domain/engine/calculation-engine'
import type { FinancialCheckpoint } from '@/domain/types'
import { ForecastScreen } from '@/features/forecast/ForecastScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const rent: FinancialCheckpoint = {
  id: 'rent-monthly',
  title: 'Rent',
  kind: 'rent',
  effect: 'outflow',
  amount: 95_000,
  dayOfMonth: 15,
  recurrence: 'monthly',
  status: 'planned',
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
}

const bonus: FinancialCheckpoint = {
  id: 'bonus-once',
  title: 'Bonus',
  kind: 'income',
  effect: 'inflow',
  amount: 25_000,
  date: '2026-07-14',
  recurrence: 'none',
  status: 'planned',
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
}

const bill: FinancialCheckpoint = {
  id: 'bill-once',
  title: 'Bill',
  kind: 'bill',
  effect: 'outflow',
  amount: 5_000,
  date: '2026-07-16',
  recurrence: 'none',
  status: 'planned',
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
}

const checkpoints = [rent, bonus, bill]

const balanceCorrections = [{
  id: 'balance',
  amount: 100_000,
  dateTime: '2026-07-12T09:00:00.000Z',
  reason: 'manual_correction' as const,
  createdAt: '2026-07-12T09:00:00.000Z',
}]

const snapshot = calculateFinancialSnapshot({
  today: '2026-07-12',
  checkpoints,
  checkpointOccurrenceResolutions: [],
  balanceCorrections,
  dailyCheckIns: [],
  optionalExpenses: [],
  settings: DEFAULT_SETTINGS,
})

const resolveCheckpointOccurrence = vi.fn()
const addBalanceCorrection = vi.fn()

const store: AppStore = {
  actionErrorMessage: null,
  addBalanceCorrection,
  addCashMovement: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint: vi.fn(),
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections,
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
  financialCheckpoints: checkpoints,
  guidanceProgress: [],
  historyUndoEntries: [],
  importBackupJson: vi.fn(),
  initialize: vi.fn(),
  isCheckingAffordability: false,
  isSaving: false,
  optionalExpenses: [],
  refresh: vi.fn(),
  recordGuidanceProgress: vi.fn(),
  resetAppData: vi.fn(),
  resolveCheckpointOccurrence,
  saveDailyCheckIn: vi.fn(),
  settings: DEFAULT_SETTINGS,
  simulatePurchase: vi.fn(),
  snapshot,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction: vi.fn(),
}

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderForecast() {
  render(
    <LocaleProvider locale="en">
      <MemoryRouter>
        <ForecastScreen />
      </MemoryRouter>
    </LocaleProvider>,
  )
}

describe('ForecastScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows event dates and completes a recurring occurrence now', async () => {
    const user = userEvent.setup()
    resolveCheckpointOccurrence.mockResolvedValue(undefined)

    renderForecast()

    expect(screen.getByText('Until next income')).toBeInTheDocument()
    const rentRow = screen.getAllByText('Rent')[0]?.closest('li')

    expect(rentRow).not.toBeNull()
    await user.click(within(rentRow as HTMLElement).getByRole('button', { name: 'Complete now' }))

    expect(resolveCheckpointOccurrence).toHaveBeenCalledWith({
      checkpointId: 'rent-monthly',
      occurrenceDate: '2026-07-15',
      status: 'completed',
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Rent completed now.')
  })

  it('completes one-time inflow and outflow events now', async () => {
    const user = userEvent.setup()
    resolveCheckpointOccurrence.mockResolvedValue(undefined)

    renderForecast()

    const bonusRow = screen.getByText('Bonus').closest('li')
    const billRow = screen.getByText('Bill').closest('li')

    expect(bonusRow).not.toBeNull()
    expect(billRow).not.toBeNull()
    await user.click(within(bonusRow as HTMLElement).getByRole('button', { name: 'Complete now' }))
    await user.click(within(billRow as HTMLElement).getByRole('button', { name: 'Complete now' }))

    expect(resolveCheckpointOccurrence).toHaveBeenNthCalledWith(1, {
      checkpointId: 'bonus-once',
      occurrenceDate: '2026-07-14',
      status: 'completed',
    })
    expect(resolveCheckpointOccurrence).toHaveBeenNthCalledWith(2, {
      checkpointId: 'bill-once',
      occurrenceDate: '2026-07-16',
      status: 'completed',
    })
  })

  it('keeps balance correction at the bottom of forecast', async () => {
    const user = userEvent.setup()
    addBalanceCorrection.mockResolvedValue(undefined)

    renderForecast()

    const timeline = screen.getByRole('heading', { name: 'Until the end of the window' }).closest('section')
    const correction = screen.getByRole('heading', { name: 'Does the balance match?' }).closest('form')

    expect(timeline).not.toBeNull()
    expect(correction).not.toBeNull()
    expect(timeline?.compareDocumentPosition(correction as Node) ?? 0).toBe(Node.DOCUMENT_POSITION_FOLLOWING)

    await user.click(screen.getByRole('button', { name: 'Update' }))
    const balanceInput = screen.getByLabelText('Current real balance')
    expect(balanceInput).toHaveAttribute('name', 'balance-correction')
    await user.type(balanceInput, '88000')
    await user.click(screen.getByRole('button', { name: 'Update balance' }))

    expect(addBalanceCorrection).toHaveBeenCalledWith({
      amount: 88_000,
      reason: 'manual_correction',
    })
  })
})
