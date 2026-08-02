import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { calculateFinancialSnapshot } from '@/domain/engine/calculation-engine'
import type { FinancialCheckpoint } from '@/domain/types'
import { ForecastScreen } from '@/features/forecast/ForecastScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

import styles from './ForecastScreen.module.css'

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

const borrowingRepayment: FinancialCheckpoint = {
  id: 'borrowing-repayment',
  title: 'Borrowing repayment',
  kind: 'mandatory_payment',
  effect: 'outflow',
  amount: 10_000,
  date: '2026-07-18',
  recurrence: 'none',
  status: 'planned',
  linkedCashMovementId: 'borrowed-money',
  createdAt: '2026-07-12T10:00:00.000Z',
  updatedAt: '2026-07-12T10:00:00.000Z',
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
const resolveGoalContribution = vi.fn()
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
  resolveGoalContribution,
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
    store.financialCheckpoints = checkpoints
    store.cashMovements = []
    store.snapshot = snapshot
  })

  it('shows event dates and completes a recurring occurrence now', async () => {
    const user = userEvent.setup()
    resolveCheckpointOccurrence.mockResolvedValue(undefined)

    renderForecast()

    expect(screen.getByText('Until next income')).toBeInTheDocument()
    const rentRow = screen.getAllByText('Rent')[0]?.closest('li')

    expect(rentRow).not.toBeNull()
    expect(within(rentRow as HTMLElement).getByText('Jul 15')).toBeInTheDocument()
    expect(rentRow).not.toHaveTextContent('2026')
    const completeButton = within(rentRow as HTMLElement).getByRole('button', { name: 'Complete event now' })
    expect(completeButton).not.toHaveTextContent('Complete event now')
    await user.click(completeButton)

    const confirmation = await screen.findByRole('dialog', { name: 'Complete event now?' })
    expect(confirmation).toHaveTextContent('“Rent” will be marked completed today.')
    expect(resolveCheckpointOccurrence).not.toHaveBeenCalled()

    await user.click(within(confirmation).getByRole('button', { name: 'Complete' }))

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
    await user.click(within(bonusRow as HTMLElement).getByRole('button', { name: 'Complete event now' }))
    await user.click(within(
      await screen.findByRole('dialog', { name: 'Complete event now?' }),
    ).getByRole('button', { name: 'Complete' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Complete event now?' })).not.toBeInTheDocument()
    })

    await user.click(within(billRow as HTMLElement).getByRole('button', { name: 'Complete event now' }))
    await user.click(within(
      await screen.findByRole('dialog', { name: 'Complete event now?' }),
    ).getByRole('button', { name: 'Complete' }))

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

  it('shows a linked borrowing repayment and completes it early', async () => {
    const user = userEvent.setup()
    resolveCheckpointOccurrence.mockResolvedValue(undefined)
    store.financialCheckpoints = [...checkpoints, borrowingRepayment]
    store.cashMovements = [{
      id: 'borrowed-money',
      direction: 'inflow',
      amount: 10_000,
      dateTime: '2026-07-12T10:00:00.000Z',
      borrowingRepaymentCheckpointId: borrowingRepayment.id,
      createdAt: '2026-07-12T10:00:00.000Z',
    }]
    store.snapshot = calculateFinancialSnapshot({
      today: '2026-07-12',
      checkpoints: store.financialCheckpoints,
      checkpointOccurrenceResolutions: [],
      balanceCorrections,
      cashMovements: store.cashMovements,
      dailyCheckIns: [],
      optionalExpenses: [],
      settings: DEFAULT_SETTINGS,
    })

    renderForecast()

    const repaymentRow = screen.getByText('Borrowing repayment').closest('li')
    expect(repaymentRow).not.toBeNull()
    expect(within(repaymentRow as HTMLElement).getByText('Jul 18')).toBeInTheDocument()
    await user.click(within(repaymentRow as HTMLElement).getByRole('button', { name: 'Complete event now' }))
    await user.click(within(
      await screen.findByRole('dialog', { name: 'Complete event now?' }),
    ).getByRole('button', { name: 'Complete' }))

    expect(resolveCheckpointOccurrence).toHaveBeenCalledWith({
      checkpointId: 'borrowing-repayment',
      occurrenceDate: '2026-07-18',
      status: 'completed',
    })
  })

  it('reserves the action column when a timeline row cannot be completed', () => {
    renderForecast()

    const baselineRow = screen.getByText('Starting point for the forecast.').closest('li')

    expect(baselineRow).not.toBeNull()
    expect(within(baselineRow as HTMLElement).queryByRole('button', { name: 'Complete event now' }))
      .not.toBeInTheDocument()
    expect(baselineRow?.querySelector(`.${styles.actionSpacer}`)).toBeInTheDocument()
  })

  it('keeps balance correction at the bottom of forecast', async () => {
    const user = userEvent.setup()
    addBalanceCorrection.mockResolvedValue(undefined)

    renderForecast()

    const timeline = screen.getByRole('heading', { name: 'Until the end of the window' }).closest('section')
    const correction = screen.getByRole('heading', { name: 'Does the balance match?' }).closest('section')

    expect(timeline).not.toBeNull()
    expect(correction).not.toBeNull()
    expect(timeline?.compareDocumentPosition(correction as Node) ?? 0).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(screen.queryByLabelText('Current real balance')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Update' }))
    expect(screen.getByRole('dialog', { name: 'Update balance' })).toBeInTheDocument()
    const balanceInput = screen.getByLabelText('Current real balance')
    expect(balanceInput).toHaveAttribute('name', 'balance-correction')
    await user.type(balanceInput, '88000')
    await user.click(screen.getByRole('button', { name: 'Update balance' }))

    expect(addBalanceCorrection).toHaveBeenCalledWith({
      amount: 88_000,
      reason: 'manual_correction',
    })
  })

  it('clears an unfinished balance correction after the modal closes', async () => {
    const user = userEvent.setup()

    renderForecast()

    await user.click(screen.getByRole('button', { name: 'Update' }))
    await user.type(screen.getByLabelText('Current real balance'), '88000')
    await user.click(screen.getByRole('button', { name: 'Close balance update' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Update balance' })).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Update' }))
    expect(screen.getByLabelText('Current real balance')).toHaveValue('')
  })

  it('marks an empty balance correction and shows one danger alert', async () => {
    const user = userEvent.setup()

    renderForecast()
    await user.click(screen.getByRole('button', { name: 'Update' }))
    await user.click(screen.getByRole('button', { name: 'Update balance' }))

    const alert = screen.getByRole('alert')
    const balanceInput = screen.getByLabelText('Current real balance')

    expect(alert).toHaveTextContent('Enter the current balance.')
    expect(screen.getAllByText('Enter the current balance.')).toHaveLength(1)
    expect(balanceInput).toHaveAttribute('aria-invalid', 'true')

    await user.type(balanceInput, '0')
    expect(balanceInput).not.toHaveAttribute('aria-invalid')
  })
})
